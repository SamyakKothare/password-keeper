# 🔐 Password Keeper v1.7

A zero-knowledge, client-side password manager built using the Web Crypto API.

## Features
- Master password protection
- AES-GCM 256-bit encryption
- PBKDF2 key derivation (100k iterations)
- Reveal & copy password (verification required)
- Secure password generator
- Encrypted vault export & import
- Password strength meter
- Auto-lock after inactivity

## Security Model
- Master password is never stored
- Vault data is encrypted before persistence
- Decryption requires correct master password
- Clipboard auto-clears after 10 seconds

⚠️ Educational project — not a replacement for production password managers.
