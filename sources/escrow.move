module escrow::escrow {
    use sui::sui::SUI;

    const EInsufficientPayment: u64 = 1;
    const EItemNotAvailable: u64 = 2;
    const ENotOwner: u64 = 3;

    public struct Escrow<T: key + store> has key {
        id: object::UID,
        item: option::Option<T>,
        price: u64,
        owner: address,
    }

    public fun create_escrow<T: key + store>(
        item: T, 
        price: u64, 
        ctx: &mut tx_context::TxContext
    ) {
        let owner = ctx.sender();
        let escrow = Escrow {
            id: object::new(ctx),
            item: option::some(item),
            price,
            owner,
        };
        sui::transfer::share_object(escrow);
    }

    public fun exchange<T: key + store>(
        mut escrow: Escrow<T>, 
        payment: sui::coin::Coin<SUI>,
        ctx: &mut tx_context::TxContext
    ) {
        let buyer = ctx.sender();
        
        assert!(payment.value() >= escrow.price, EInsufficientPayment);
        
        assert!(escrow.item.is_some(), EItemNotAvailable);
        
        let item = escrow.item.extract();
        
        sui::transfer::public_transfer(item, buyer);
        
        sui::transfer::public_transfer(payment, escrow.owner);
        
        let Escrow { id, item, price: _, owner: _ } = escrow;
        item.destroy_none();
        id.delete();
    }

    public fun cancel<T: key + store>(
        mut escrow: Escrow<T>,
        ctx: &mut tx_context::TxContext
    ) {
        let requester = ctx.sender();
        
        assert!(requester == escrow.owner, ENotOwner);
        
        assert!(escrow.item.is_some(), EItemNotAvailable);
        
        let item = escrow.item.extract();
        sui::transfer::public_transfer(item, escrow.owner);
        
        let Escrow { id, item, price: _, owner: _ } = escrow;
        item.destroy_none();
        id.delete();
    }
}

