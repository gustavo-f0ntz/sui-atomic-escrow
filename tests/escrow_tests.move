#[test_only]
module escrow::escrow_tests {
    use escrow::escrow;
    use sui::test_scenario::{Self as test, next_tx, ctx};
    use sui::sui::SUI;
    use sui::coin;

    // ============================================================================
    // ESCROW OWNERSHIP FLOW
    // ============================================================================
    // 
    // 1. OWNED (Seller)
    //    Item starts as owned by seller
    //
    // 2. WRAPPED (Escrow)
    //    create_escrow(): Item is wrapped inside Option<T> within Escrow struct
    //    Item becomes hidden/locked inside the Escrow
    //
    // 3. SHARED (Public)
    //    transfer::share_object(escrow)
    //    Anyone can view the Escrow, but cannot directly access the wrapped item
    //
    // 4. ATOMIC SWAP
    //    exchange(): All operations execute atomically:
    //      - Unwrap: Extract item from Escrow
    //      - Transfer: Item -> Buyer, Payment -> Seller
    //      - Cleanup: Destroy empty Escrow
    //
    // 5. OWNED (Buyer)
    //    Item is now owned by buyer
    //
    // Security guarantees:
    // - assert!(payment >= price): Ensures sufficient payment or aborts
    // - assert!(sender == owner): Only owner can cancel
    // - Option<T>: Prevents double-spending via linear types
    //
    // Abilities:
    // - T: key + store: Item can be stored and transferred
    // - Escrow: key: Can be shared as an object
    // ============================================================================

    // Test NFT struct
    public struct Sword has key, store {
        id: object::UID,
        attack: u64,
    }

    fun create_sword(attack: u64, ctx: &mut tx_context::TxContext): Sword {
        Sword {
            id: object::new(ctx),
            attack,
        }
    }

    // ============================================
    // TEST A: Seller creates escrow
    // 
    // Ownership Flow:
    // 1. Sword starts as Owned by seller
    // 2. Seller passes Sword to create_escrow()
    // 3. Function wraps Sword inside Escrow's Option<T>
    // 4. Escrow becomes Shared Object (publicly visible)
    // 5. Sword remains Wrapped inside Escrow (locked)
    // ============================================
    #[test]
    fun test_alice_creates_escrow() {
        let alice = @0xA11CE;
        
        let mut scenario = test::begin(alice);
        {
            // Seller creates sword (Ownership: Owned by Alice)
            let sword = create_sword(100, ctx(&mut scenario));
            
            // Seller wraps sword in Escrow for 10 SUI
            // Move Logic: sword -> Escrow.item (Wrapped)
            // Result: transfer::share_object(escrow) -> Shared Object
            escrow::create_escrow(sword, 10_000_000_000, ctx(&mut scenario)); // 10 SUI = 10 * 10^9 MIST
        };
        
        // Verify Escrow was created as Shared Object
        next_tx(&mut scenario, alice);
        {
            // Success if execution reaches here
        };
        
        test::end(scenario);
    }

    // ============================================
    // TEST B: Buyer exchanges payment for item (happy path)
    // 
    // Atomic Swap Flow:
    // 1. Buyer passes Escrow (Shared) + Coin<SUI>
    // 2. Verification: payment.value() >= escrow.price?
    // 3. Atomic operations (all or nothing):
    //    - Unwrap: Extract item from Escrow
    //    - Transfer: Item -> Buyer
    //    - Transfer: Payment -> Seller
    //    - Cleanup: Destroy empty Escrow
    // 4. Final ownership: Sword = Owned by Buyer
    // ============================================
    #[test]
    fun test_bob_exchanges_successfully() {
        let alice = @0xA11CE;
        let bob = @0xB0B;
        
        let mut scenario = test::begin(alice);
        
        // Step 1: Seller creates Escrow (Sword becomes Wrapped)
        {
            let sword = create_sword(100, ctx(&mut scenario));
            escrow::create_escrow(sword, 10_000_000_000, ctx(&mut scenario));
        };
        
        // Step 2: Buyer executes atomic swap
        next_tx(&mut scenario, bob);
        {
            // Buyer accesses Shared Escrow object
            let escrow = test::take_shared<escrow::Escrow<Sword>>(&scenario);
            
            // Buyer creates payment of exact amount (10 SUI)
            let payment = coin::mint_for_testing<SUI>(10_000_000_000, ctx(&mut scenario));
            
            // Atomic swap execution:
            // - Verify: payment >= price
            // - Unwrap: extract sword from Escrow
            // - Transfer: sword -> Bob, payment -> Alice
            // - Cleanup: destroy empty Escrow
            escrow::exchange(escrow, payment, ctx(&mut scenario));
        };
        
        // Step 3: Verify buyer received the item
        next_tx(&mut scenario, bob);
        {
            assert!(test::has_most_recent_for_address<Sword>(bob), 1);
            let sword = test::take_from_address<Sword>(&scenario, bob);
            assert!(sword.attack == 100, 2);
            test::return_to_address(bob, sword);
        };
        
        test::end(scenario);
    }

    // ============================================
    // TEST C: Seller cancels escrow
    // 
    // Cancellation Flow:
    // 1. Seller calls cancel()
    // 2. Verification: ctx.sender() == escrow.owner?
    // 3. Operations:
    //    - Unwrap: Extract item from Escrow
    //    - Transfer: Return item to seller
    //    - Cleanup: Destroy Escrow
    // 4. Final ownership: Sword = Owned by Seller (original owner)
    // ============================================
    #[test]
    fun test_alice_cancels_escrow() {
        let alice = @0xA11CE;
        
        let mut scenario = test::begin(alice);
        
        // Step 1: Seller creates Escrow (Sword becomes Wrapped)
        {
            let sword = create_sword(150, ctx(&mut scenario));
            escrow::create_escrow(sword, 20_000_000_000, ctx(&mut scenario));
        };
        
        // Step 2: Seller cancels escrow
        next_tx(&mut scenario, alice);
        {
            let escrow = test::take_shared<escrow::Escrow<Sword>>(&scenario);
            // Verification: requester == owner (only owner can cancel)
            // Unwrap + Transfer: return sword to seller
            // Cleanup: destroy Escrow
            escrow::cancel(escrow, ctx(&mut scenario));
        };
        
        // Step 3: Verify seller recovered the item
        next_tx(&mut scenario, alice);
        {
            assert!(test::has_most_recent_for_address<Sword>(alice), 3);
            let sword = test::take_from_address<Sword>(&scenario, alice);
            assert!(sword.attack == 150, 4);
            test::return_to_address(alice, sword);
        };
        
        test::end(scenario);
    }

    // ============================================
    // TEST D: Buyer fails with insufficient payment
    // 
    // Security (Price Verification):
    // 1. Buyer attempts exchange() with 9.99 SUI (price = 10 SUI)
    // 2. Verification: payment.value() >= escrow.price? FAIL
    // 3. assert! aborts with EInsufficientPayment
    // 4. Result: Transaction aborted
    //    - No state changes
    //    - Sword remains in Escrow
    //    - Buyer retains payment
    // ============================================
    #[test]
    #[expected_failure(abort_code = 1)]
    fun test_bob_fails_insufficient_payment() {
        let alice = @0xA11CE;
        let bob = @0xB0B;
        
        let mut scenario = test::begin(alice);
        
        // Step 1: Seller creates Escrow (price: 10 SUI)
        {
            let sword = create_sword(100, ctx(&mut scenario));
            escrow::create_escrow(sword, 10_000_000_000, ctx(&mut scenario));
        };
        
        // Step 2: Buyer attempts payment with insufficient funds (9.99 SUI)
        next_tx(&mut scenario, bob);
        {
            let escrow = test::take_shared<escrow::Escrow<Sword>>(&scenario);
            let payment = coin::mint_for_testing<SUI>(9_990_000_000, ctx(&mut scenario)); // 9.99 SUI
            
            // Security check: assert!(payment >= price) aborts transaction
            escrow::exchange(escrow, payment, ctx(&mut scenario));
        };
        
        test::end(scenario);
    }

    // ============================================
    // TEST E: Non-owner cannot cancel escrow
    // 
    // Access Control (Owner Protection):
    // 1. Non-owner attempts cancel()
    // 2. Verification: ctx.sender() == escrow.owner? FAIL
    //    - Caller = @0xB0B (Bob)
    //    - Owner = @0xA11CE (Alice)
    // 3. assert! aborts with ENotOwner
    // 4. Result: Only owner can cancel
    // ============================================
    #[test]
    #[expected_failure(abort_code = 3)]
    fun test_bob_cannot_cancel() {
        let alice = @0xA11CE;
        let bob = @0xB0B;
        
        let mut scenario = test::begin(alice);
        
        // Step 1: Seller creates Escrow (Alice is owner)
        {
            let sword = create_sword(100, ctx(&mut scenario));
            escrow::create_escrow(sword, 10_000_000_000, ctx(&mut scenario));
        };
        
        // Step 2: Non-owner attempts cancellation (must fail)
        next_tx(&mut scenario, bob);
        {
            let escrow = test::take_shared<escrow::Escrow<Sword>>(&scenario);
            // Access control: assert!(sender == owner) aborts
            escrow::cancel(escrow, ctx(&mut scenario));
        };
        
        test::end(scenario);
    }
}

