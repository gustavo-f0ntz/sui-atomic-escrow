module escrow::sword {
    use std::string::{Self, String};
    
    public struct Sword has key, store {
        id: object::UID,
        name: String,
        attack: u64,
    }
    
    public fun forge_sword(
        name: vector<u8>,
        attack: u64,
        ctx: &mut tx_context::TxContext
    ): Sword {
        Sword {
            id: object::new(ctx),
            name: string::utf8(name),
            attack,
        }
    }
    
    entry fun mint_sword(
        name: vector<u8>,
        attack: u64,
        ctx: &mut tx_context::TxContext
    ) {
        let sword = forge_sword(name, attack, ctx);
        sui::transfer::public_transfer(sword, ctx.sender());
    }
}
