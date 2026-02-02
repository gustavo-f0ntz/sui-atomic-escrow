import { useSignAndExecuteTransaction } from '@mysten/dapp-kit'
import { Transaction } from '@mysten/sui/transactions'
import { useState } from 'react'
import { PACKAGE_ID, ESCROW_MODULE, SWORD_MODULE, EXAMPLE_TYPE } from '../constants'

export default function CreateEscrow() {
    const { mutate: signAndExecute } = useSignAndExecuteTransaction()

    const [itemType, setItemType] = useState(EXAMPLE_TYPE)
    const [itemId, setItemId] = useState('')
    const [price, setPrice] = useState('')
    const [status, setStatus] = useState('')
    const [mintStatus, setMintStatus] = useState('')

    const handleMint = () => {
        const tx = new Transaction()
        // entry fun mint_sword(name: vector<u8>, attack: u64, ctx: &mut tx_context::TxContext)
        tx.moveCall({
            target: `${PACKAGE_ID}::${SWORD_MODULE}::mint_sword`,
            arguments: [
                tx.pure.string('Excalibur'),
                tx.pure.u64(100),
            ],
        })

        signAndExecute(
            { transaction: tx },
            {
                onSuccess: (result) => {
                    console.log('Minted:', result)
                    setMintStatus(`Minted! Check your wallet for the new object. Digest: ${result.digest}`)
                },
                onError: (error) => {
                    setMintStatus(`Mint Error: ${error.message}`)
                },
            },
        )
    }

    const handleCreate = () => {
        if (!itemId || !price || !itemType) return

        const tx = new Transaction()

        // Create Escrow Call
        // public fun create_escrow<T: key + store>(item: T, price: u64, ctx: &mut tx_context::TxContext)
        tx.moveCall({
            target: `${PACKAGE_ID}::${ESCROW_MODULE}::create_escrow`,
            typeArguments: [itemType],
            arguments: [
                tx.object(itemId),
                tx.pure.u64(BigInt(parseFloat(price) * 1_000_000_000)), // Assuming input is SUI, converting to MIST
            ],
        })

        signAndExecute(
            {
                transaction: tx,
            },
            {
                onSuccess: (result) => {
                    console.log('Executed transaction:', result)
                    setStatus(`Escrow Created! Digest: ${result.digest}`)
                    setItemId('')
                    setPrice('')
                },
                onError: (error) => {
                    console.error(error)
                    setStatus(`Error: ${error.message}`)
                },
            },
        )
    }

    return (
        <div className="space-y-8">
            {/* Demo helper */}
            <div className="bg-blue-50 border border-blue-100 rounded-md p-4">
                <h4 className="text-sm font-semibold text-blue-800">Need a Test Item?</h4>
                <p className="text-sm text-blue-600 mt-1">
                    Mint a demo "Sword" NFT to your wallet so you have something to sell.
                </p>
                <button
                    onClick={handleMint}
                    className="mt-3 inline-flex items-center px-3 py-1.5 border border-transparent text-xs font-medium rounded text-blue-700 bg-blue-100 hover:bg-blue-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                >
                    Mint Demo Sword
                </button>
                {mintStatus && <p className="mt-2 text-xs text-blue-700 break-all">{mintStatus}</p>}
            </div>

            <div className="space-y-6">
                <div>
                    <h3 className="text-lg font-medium text-gray-900">Create New Escrow</h3>
                    <p className="mt-1 text-sm text-gray-500">
                        Lock an item you own into an escrow contract. You set the price.
                    </p>
                </div>

                <div className="grid grid-cols-1 gap-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700">Item Type (Move Struct)</label>
                        <input
                            type="text"
                            value={itemType}
                            onChange={(e) => setItemType(e.target.value)}
                            className="mt-1 block w-full rounded-md border text-black border-gray-300 px-3 py-2 focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
                            placeholder="0x...::module::Type"
                        />
                        <p className="mt-1 text-xs text-gray-400">Example: {EXAMPLE_TYPE}</p>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700">Item Object ID</label>
                        <input
                            type="text"
                            value={itemId}
                            onChange={(e) => setItemId(e.target.value)}
                            className="mt-1 block w-full rounded-md border text-black border-gray-300 px-3 py-2 focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
                            placeholder="0x..."
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700">Price (SUI)</label>
                        <input
                            type="number"
                            value={price}
                            onChange={(e) => setPrice(e.target.value)}
                            className="mt-1 block w-full rounded-md border text-black border-gray-300 px-3 py-2 focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
                            placeholder="1.5"
                            step="0.1"
                        />
                    </div>

                    <button
                        onClick={handleCreate}
                        disabled={!itemId || !price || !itemType}
                        className="mt-4 w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        Create Escrow
                    </button>

                    {status && (
                        <div className={`p-4 rounded-md ${status.includes('Error') ? 'bg-red-50 text-red-700' : 'bg-green-50 text-green-700'}`}>
                            <p className="text-sm break-all">{status}</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    )
}
