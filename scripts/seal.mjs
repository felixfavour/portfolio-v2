// Encrypts a private JSON file so it can live in this public repo.
//   node scripts/seal.mjs <in.json> <out.json> <password> [linkKey]
// The page needs both the password and the link key (the part after # in the URL).
// Keep the plaintext in data/private/, which git ignores.
import { readFileSync, writeFileSync } from "node:fs"
import { webcrypto as crypto } from "node:crypto"

const [input, output, password, givenKey] = process.argv.slice(2)
if (!password) {
  console.error("usage: node scripts/seal.mjs <in.json> <out.json> <password> [linkKey]")
  process.exit(1)
}
const hex = (bytes) => Buffer.from(bytes).toString("hex")
const b64 = (bytes) => Buffer.from(bytes).toString("base64")
const linkKey = givenKey ?? hex(crypto.getRandomValues(new Uint8Array(16)))
const word = password.toLowerCase().replace(/[^a-z]/g, "")
const iterations = 600000
const salt = crypto.getRandomValues(new Uint8Array(16))
const iv = crypto.getRandomValues(new Uint8Array(12))

const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(`${linkKey}:${word}`), "PBKDF2", false, ["deriveKey"])
const key = await crypto.subtle.deriveKey(
  { name: "PBKDF2", hash: "SHA-256", salt, iterations },
  base,
  { name: "AES-GCM", length: 256 },
  false,
  ["encrypt"]
)
const plain = new TextEncoder().encode(JSON.stringify(JSON.parse(readFileSync(input, "utf8"))))
const data = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, plain)
// `check` lets the page tell a broken link from a wrong answer, without helping anyone guess either.
const check = hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`link:${linkKey}`))).slice(0, 16)
writeFileSync(output, JSON.stringify({ v: 1, iterations, check, salt: b64(salt), iv: b64(iv), data: b64(data) }))
console.log(`sealed ${plain.length} bytes. link key: ${linkKey}`)
