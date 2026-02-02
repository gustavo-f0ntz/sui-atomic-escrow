# 🧑‍🏫 Workshop Cheat Sheet (Gabarito)

Aqui estão os trechos de código que os alunos precisam implementar. Use isso para guiar a aula ou colar no chat se eles travarem.

## 1. Configuração inicial (`constants.ts`)

O aluno precisa pegar o ID do pacote que ele publicou.

```typescript
export const PACKAGE_ID = '0x...'; // <--- ID do contrato publicado
```

## 2. Criar Escrow (`CreateEscrow.tsx`)

O objetivo é implementar a função `handleCreate`.

```typescript
const handleCreate = () => {
    if (!itemId || !price || !itemType) return

    const tx = new Transaction()
    
    // Converter preço para MIST (u64)
    // ATENÇÃO: BigInt é necessário
    const priceMist = BigInt(parseFloat(price) * 1_000_000_000)

    // Move Call
    // public fun create_escrow<T>(item: T, price: u64, ctx: &mut TxContext)
    tx.moveCall({
      target: `${PACKAGE_ID}::${ESCROW_MODULE}::create_escrow`,
      typeArguments: [itemType],
      arguments: [
        tx.object(itemId),    // Passar o ID do objeto
        tx.pure.u64(priceMist) // Passar o preço como u64
      ],
    })

    signAndExecute({ transaction: tx }, {
        onSuccess: (r) => setStatus(`Sucesso! Digest: ${r.digest}`),
        onError: (e) => setStatus(`Erro: ${e.message}`)
    })
}
```

## 3. Comprar / Exchange (`EscrowInterface.tsx`)

Essa é a parte mais complexa ("O Desafio"), pois envolve `splitCoins`.

```typescript
const handleExchange = () => {
    if (!escrowId || !escrowData) return

    const tx = new Transaction()
    const priceMIST = BigInt(escrowData.price)

    // 1. Separar o dinheiro do Gas (splitCoins)
    // tx.gas representa a moeda usada para pagar o gas
    // Retorna um array (destructuring ajuda)
    const [paymentCoin] = tx.splitCoins(tx.gas, [tx.pure.u64(priceMIST)])

    // 2. Chamar a função exchange
    // public fun exchange<T>(escrow: Escrow<T>, payment: Coin<SUI>, ctx: &mut TxContext)
    tx.moveCall({
      target: `${PACKAGE_ID}::${ESCROW_MODULE}::exchange`,
      typeArguments: [itemType], // Importante: Tem que ser o mesmo tipo do item!
      arguments: [
        tx.object(escrowId),
        paymentCoin, // Passar a moeda que acabamos de separar
      ],
    })

    signAndExecute({ transaction: tx }, {
        onSuccess: (r) => {
            setStatus(`Compra realizada! Digest: ${r.digest}`)
            refetch() // Atualizar a UI
        },
        onError: (e) => setStatus(`Erro: ${e.message}`),
    })
}
```

## 4. Cancelar (Opcional)

```typescript
const handleCancel = () => {
    if (!escrowId) return
    const tx = new Transaction()

    tx.moveCall({
      target: `${PACKAGE_ID}::${ESCROW_MODULE}::cancel`,
      typeArguments: [itemType],
      arguments: [tx.object(escrowId)],
    })

    signAndExecute({ transaction: tx }, {
      onSuccess: (r) => setStatus(`Cancelado!`),
      onError: (e) => setStatus(`Erro: ${e.message}`)
    })
}
```
