import { useCurrentAccount, useSignAndExecuteTransaction, useSuiClientQuery } from '@mysten/dapp-kit'
import { Transaction } from '@mysten/sui/transactions'
import { useState } from 'react'
import { PACKAGE_ID, ESCROW_MODULE, EXAMPLE_TYPE } from '../constants'

export default function EscrowInterface() {
    const account = useCurrentAccount()
    const { mutate: signAndExecute } = useSignAndExecuteTransaction()

    const [escrowId, setEscrowId] = useState('')
    const [itemType, setItemType] = useState(EXAMPLE_TYPE)
    const [lookupId, setLookupId] = useState('') // The ID used for the query
    const [status, setStatus] = useState('')

    // Query Escrow Object
    const { data: escrowObject, isPending, error, refetch } = useSuiClientQuery('getObject', {
        id: lookupId,
        options: { showContent: true, showOwner: true },
    }, {
        enabled: !!lookupId,
    })

    // Parse fields
    const getEscrowFields = () => {
        if (!escrowObject || !escrowObject.data || !escrowObject.data.content) return null
        if (escrowObject.data.content.dataType !== 'moveObject') return null

        // Check type roughly
        if (!escrowObject.data.content.type.includes('::escrow::Escrow')) return null

        const fields = escrowObject.data.content.fields as any
        return {
            price: fields.price,
            owner: fields.owner,
            itemId: fields.item?.fields?.id?.id || 'Unknown', // Option<T> structure might vary slightly in JSON representation
            itemData: fields.item
        }
    }

    const escrowData = getEscrowFields()

    const handleLookup = () => {
        setLookupId(escrowId)
    }

    const handleExchange = () => {
        if (!escrowId || !escrowData) return
        setStatus('Preparing exchange...')

        const tx = new Transaction()
        const priceMIST = BigInt(escrowData.price)

        // Split coin for payment
        // Function: split_coin(coin: &mut Coin<T>, split_amount: u64, ctx: &mut TxContext): Coin<T>
        // We need to pass the coin to split. Let's use tx.gas
        const [paymentCoin] = tx.splitCoins(tx.gas, [tx.pure.u64(priceMIST)])

        // Call exchange
        // public fun exchange<T>(escrow: Escrow<T>, payment: Coin<SUI>, ctx: &mut TxContext)
        tx.moveCall({
            target: `${PACKAGE_ID}::${ESCROW_MODULE}::exchange`,
            typeArguments: [itemType], // Must match or it will fail
            arguments: [
                tx.object(escrowId),
                paymentCoin,
            ],
        })

        signAndExecute(
            { transaction: tx },
            {
                onSuccess: (result) => {
                    setStatus(`Exchange Successful! Digest: ${result.digest}`)
                    refetch()
                },
                onError: (e) => setStatus(`Exchange Error: ${e.message}`),
            },
        )
    }

    const handleCancel = () => {
        if (!escrowId) return
        const tx = new Transaction()

        tx.moveCall({
            target: `${PACKAGE_ID}::${ESCROW_MODULE}::cancel`,
            typeArguments: [itemType],
            arguments: [tx.object(escrowId)],
        })

        signAndExecute(
            { transaction: tx },
            {
                onSuccess: (result) => {
                    setStatus(`Escrow Cancelled! Digest: ${result.digest}`)
                    refetch()
                },
                onError: (e) => setStatus(`Cancel Error: ${e.message}`),
            },
        )
    }

    return (
        <div className="space-y-6">
            <div>
                <h3 className="text-lg font-medium text-gray-900">Interact with Escrow</h3>
                <p className="mt-1 text-sm text-gray-500">
                    View details, buy the item, or cancel your own escrow.
                </p>
            </div>

            {/* Lookup Section */}
            <div className="grid grid-cols-1 gap-4 bg-gray-50 p-4 rounded-lg">
                <div>
                    <label className="block text-sm font-medium text-gray-700">Escrow Object ID</label>
                    <div className="mt-1 flex rounded-md shadow-sm">
                        <input
                            type="text"
                            value={escrowId}
                            onChange={(e) => setEscrowId(e.target.value)}
                            className="flex-1 min-w-0 block w-full px-3 py-2 rounded-none rounded-l-md border text-black border-gray-300 focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                            placeholder="0x..."
                        />
                        <button
                            onClick={handleLookup}
                            className="inline-flex items-center px-4 py-2 border border-l-0 border-gray-300 rounded-r-md bg-gray-100 text-gray-700 hover:bg-gray-200 focus:outline-none focus:ring-1 focus:ring-blue-500 font-medium text-sm"
                        >
                            Lookup
                        </button>
                    </div>
                </div>

                <div>
                    <label className="block text-sm font-medium text-gray-700">Item Type</label>
                    <input
                        type="text"
                        value={itemType}
                        onChange={(e) => setItemType(e.target.value)}
                        className="mt-1 block w-full rounded-md border text-black border-gray-300 px-3 py-2 focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
                    />
                    <p className="text-xs text-gray-500 mt-1">Must match the escrow's item type exactly.</p>
                </div>
            </div>

            {/* Status Output */}
            {status && (
                <div className={`p-4 rounded-md ${status.includes('Error') ? 'bg-red-50 text-red-700' : 'bg-blue-50 text-blue-700'}`}>
                    <p className="text-sm break-all">{status}</p>
                </div>
            )}

            {/* Details & Actions */}
            {isPending && <div className="text-gray-500 text-center py-4">Loading escrow data...</div>}

            {error && (
                <div className="text-red-500 bg-red-50 p-3 rounded text-sm">
                    Failed to fetch object. Check ID and network.
                </div>
            )}

            {escrowData && !error && (
                <div className="border border-gray-200 rounded-md p-6 bg-white space-y-4">
                    <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                            <span className="block text-gray-500">Price</span>
                            <span className="font-semibold text-gray-900">
                                {Number(escrowData.price) / 1_000_000_000} SUI
                            </span>
                        </div>
                        <div>
                            <span className="block text-gray-500">Seller</span>
                            <span className="font-mono text-gray-700 truncate block" title={escrowData.owner}>{escrowData.owner}</span>
                        </div>
                        <div className="col-span-2">
                            <span className="block text-gray-500">Included Item</span>
                            <pre className="mt-1 bg-gray-50 p-2 rounded text-xs overflow-x-auto text-gray-800">
                                {JSON.stringify(escrowData.itemData, null, 2)}
                            </pre>
                        </div>
                    </div>

                    <div className="pt-4 border-t border-gray-100 flex gap-4">
                        <button
                            onClick={handleExchange}
                            className="flex-1 py-2 px-4 bg-green-600 hover:bg-green-700 text-white rounded-md font-medium shadow-sm transition-colors"
                        >
                            Buy Item
                        </button>

                        {account && escrowData.owner === account.address && (
                            <button
                                onClick={handleCancel}
                                className="flex-1 py-2 px-4 bg-red-100 hover:bg-red-200 text-red-700 rounded-md font-medium transition-colors"
                            >
                                Cancel Escrow
                            </button>
                        )}
                    </div>
                </div>
            )}
        </div>
    )
}
