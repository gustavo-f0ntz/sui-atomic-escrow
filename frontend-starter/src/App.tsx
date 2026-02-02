import { ConnectButton, useCurrentAccount } from '@mysten/dapp-kit'
import { useState } from 'react'
import CreateEscrow from './components/CreateEscrow'
import EscrowInterface from './components/EscrowInterface'

export default function App() {
  const account = useCurrentAccount()
  const [activeTab, setActiveTab] = useState<'create' | 'view'>('create')

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 font-sans">
      <header className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
          <h1 className="text-2xl font-bold text-blue-600 tracking-tight">Sui Atomic Escrow</h1>
          <ConnectButton />
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {!account ? (
          <div className="text-center py-20 bg-white rounded-xl shadow-sm border border-gray-100 mt-10">
            <h2 className="text-2xl font-semibold text-gray-800 mb-2">Welcome to Atomic Escrow</h2>
            <p className="text-gray-500 mb-6">Connect your wallet to create trustless trades on Sui.</p>
            <div className="inline-block transform scale-125 origin-top">
              {/* Connect button is already in header, but visual cue helps */}
              <span className="text-sm text-blue-500">↗ Use the button top right</span>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="bg-white p-1 rounded-lg shadow-sm border border-gray-100 flex">
              <button
                onClick={() => setActiveTab('create')}
                className={`flex-1 py-3 px-4 rounded-md text-sm font-medium transition-all duration-200 ${activeTab === 'create'
                    ? 'bg-blue-50 text-blue-700 shadow-sm'
                    : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'
                  }`}
              >
                Create Escrow
              </button>
              <button
                onClick={() => setActiveTab('view')}
                className={`flex-1 py-3 px-4 rounded-md text-sm font-medium transition-all duration-200 ${activeTab === 'view'
                    ? 'bg-blue-50 text-blue-700 shadow-sm'
                    : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'
                  }`}
              >
                View / Interact
              </button>
            </div>

            <div className="bg-white rounded-xl shadow-lg border border-gray-100 p-6 sm:p-8">
              {activeTab === 'create' ? <CreateEscrow /> : <EscrowInterface />}
            </div>
          </div>
        )}
      </main>
    </div>
  )
}
