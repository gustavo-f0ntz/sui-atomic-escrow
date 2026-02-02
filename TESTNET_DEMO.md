# 🎮 TESTNET DEMO: Escrow com 2 Carteiras

## 📝 Informações Importantes

**Package ID:** `0xbfd5a3d48b2c25a77b5db65cbded6432ac748defb96a94bc702c36ab169215d3`

**Carteiras disponíveis:**
- **Alice (flamboyant-alexandrite):** `0xf0a0e574eb6e8e987b9a6cbb643bac6cbd171aa3785652a0a6ac99098f26fb75` ← ATIVA
- **Bob (escolha uma das outras):** Ex: `contaDEV` = `0xa7791e7360e9e4a6860cb92b41767e34f406d89eaf07e7e8f925a99682cc948d`

---

## 🗡️ PASSO 1: Alice cria uma Espada NFT

```bash
# Alice mintar uma espada "Excalibur" com Attack 999
sui client call \
  --package 0xbfd5a3d48b2c25a77b5db65cbded6432ac748defb96a94bc702c36ab169215d3 \
  --module sword \
  --function mint_sword \
  --args "Excalibur" 999 \
  --gas-budget 10000000
```

**O que vai acontecer:**
- Alice vai receber um NFT Sword
- Anote o **Sword Object ID** que aparece em "Created Objects"

---

## 📦 PASSO 2: Alice coloca a Espada no Escrow por 2 SUI

```bash
# Substitua <SWORD_OBJECT_ID> pelo ID da espada criada acima
# 2 SUI = 2_000_000_000 MIST
sui client call \
  --package 0xbfd5a3d48b2c25a77b5db65cbded6432ac748defb96a94bc702c36ab169215d3 \
  --module escrow \
  --function create_escrow \
  --type-args 0xbfd5a3d48b2c25a77b5db65cbded6432ac748defb96a94bc702c36ab169215d3::sword::Sword \
  --args <SWORD_OBJECT_ID> 2000000000 \
  --gas-budget 10000000
```

**O que vai acontecer:**
- Escrow vira Shared Object (qualquer um pode ver)
- Espada fica "presa" dentro do Escrow
- Anote o **Escrow Object ID** que aparece em "Created Objects"

---

## 💰 PASSO 3: Trocar para a carteira Bob

```bash
# Trocar para outra carteira (ex: contaDEV)
sui client switch --address contaDEV
```

**Confirme que trocou:**
```bash
sui client active-address
```
Deve mostrar o endereço do Bob (não Alice)

---

## 🤝 PASSO 4: Bob compra a Espada por 2 SUI

Primeiro, Bob precisa separar exatamente 2 SUI de suas moedas:

```bash
# Ver moedas do Bob
sui client gas

# Dividir moeda para pegar exatamente 2 SUI
# Substitua <COIN_ID> por uma moeda que Bob possui
sui client split-coin \
  --coin-id <COIN_ID> \
  --amounts 2000000000 \
  --gas-budget 10000000
```

Anote o **novo COIN_ID de 2 SUI** criado.

Agora Bob faz a troca:

```bash
# Substitua:
# <ESCROW_OBJECT_ID> = ID do Escrow criado por Alice
# <COIN_2_SUI_ID> = ID da moeda de 2 SUI que Bob separou
sui client call \
  --package 0xbfd5a3d48b2c25a77b5db65cbded6432ac748defb96a94bc702c36ab169215d3 \
  --module escrow \
  --function exchange \
  --type-args 0xbfd5a3d48b2c25a77b5db65cbded6432ac748defb96a94bc702c36ab169215d3::sword::Sword \
  --args <ESCROW_OBJECT_ID> <COIN_2_SUI_ID> \
  --gas-budget 10000000
```

---

## ✅ PASSO 5: Verificar o Resultado

**Bob recebeu a Espada:**
```bash
# Ver objetos do Bob
sui client objects
```

Você deve ver a Sword "Excalibur" agora pertence a Bob!

**Alice recebeu os 2 SUI:**
```bash
# Voltar para Alice
sui client switch --address flamboyant-alexandrite

# Ver moedas de Alice
sui client gas
```

Alice agora tem 2 SUI a mais! 🎉

---

## 🧪 TESTE ALTERNATIVO: Cancelamento

Se quiser testar o `cancel` em vez do `exchange`:

```bash
# (Como Alice) Cancelar o escrow
sui client call \
  --package 0xbfd5a3d48b2c25a77b5db65cbded6432ac748defb96a94bc702c36ab169215d3 \
  --module escrow \
  --function cancel \
  --type-args 0xbfd5a3d48b2c25a77b5db65cbded6432ac748defb96a94bc702c36ab169215d3::sword::Sword \
  --args <ESCROW_OBJECT_ID> \
  --gas-budget 10000000
```

A espada volta para Alice e o Escrow é destruído.

---

## 🔗 Ver na Blockchain

Você pode ver todos os objetos no Sui Explorer:

- **Escrow:** `https://testnet.suivision.xyz/object/<ESCROW_ID>`
- **Sword:** `https://testnet.suivision.xyz/object/<SWORD_ID>`
- **Transações:** `https://testnet.suivision.xyz/txblock/<TX_DIGEST>`

---

## 📚 Resumo da Jornada

1. ✅ Alice mintar Sword NFT
2. ✅ Alice cria Escrow (Sword fica Wrapped, Escrow vira Shared)
3. ✅ Bob compra com 2 SUI (Atomic Swap)
4. ✅ Sword → Bob, 2 SUI → Alice
5. ✅ Escrow é destruído

**PARABÉNS! Você testou o Escrow completo na testnet! 🚀**
