# Escrow Smart Contract

A generic atomic swap implementation on Sui blockchain enabling trustless peer-to-peer exchange of digital assets.

## Overview

This escrow contract allows two parties to exchange items (NFTs, tokens, etc.) for SUI in a single atomic transaction, eliminating the need for trust between parties.

## Features

- **Generic Implementation**: Works with any asset type that has `key + store` abilities
- **Atomic Swaps**: All-or-nothing execution guarantees safety
- **Shared Objects**: Publicly accessible but secure
- **Cancellation**: Sellers can cancel before exchange
- **Price Protection**: Enforces exact payment amounts
