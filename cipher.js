/**
 * ═══════════════════════════════════════════════════════════════
 *  OPERATION MIDNIGHT MERIDIAN — Cipher Engine
 *  A simplified Enigma-style substitution cipher module.
 *  Honoring Alan Turing and his code-breaking legacy.
 * ═══════════════════════════════════════════════════════════════
 */

// ──────────────────────────────────────────────
// Intercepted military transmissions pool
// ──────────────────────────────────────────────
const MESSAGES = [
  "CONVOY ALPHA BEARING TWO SEVEN ZERO DEGREES NORTH",
  "DEPLOY WOLFPACK TO GRID REFERENCE NOVEMBER FOUR",
  "ENIGMA ROTATION SCHEDULED AT SOLAR MIDNIGHT",
  "SUBMARINE DIVISION NINE PROCEED TO SECTOR ECHO",
  "URGENT SUPPLY ROUTE COMPROMISED REROUTE ALL SHIPS",
  "INTELLIGENCE CONFIRMS HOSTILE FLEET NEAR MERIDIAN",
  "DEPTH CHARGES AUTHORIZED AT COORDINATES BRAVO SIX",
  "MAINTAIN RADIO SILENCE UNTIL FURTHER ORDERS GIVEN",
  "TURING MACHINE DETECTS PATTERN ANOMALY IN SECTOR",
  "SOLSTICE PROTOCOL ACTIVATED ALL UNITS ON ALERT NOW",
  "REQUEST AIR SUPPORT GRID ECHO FOUR SEVEN URGENT",
  "ENEMY CIPHER KEY CHANGED RECOMPUTE OFFSET AT ONCE",
  "NORTHERN FLEET REPOSITIONING TO ARCTIC CIRCLE NOW",
  "SOUTHERN CONVOY DEPARTED PORT AT ZERO SIX HUNDRED",
  "INTERCEPTED ENEMY COORDINATES BEARING ONE EIGHT ZERO",
  "OPERATION MIDNIGHT MERIDIAN IS NOW IN EFFECT CONFIRM",
  "ALL STATIONS REPORT STATUS BEFORE NEXT KEY ROTATION",
  "SECURE CHANNEL OMEGA FOR PRIORITY TRAFFIC ONLY NOW",
];

/**
 * CipherEngine
 * Handles Caesar-style substitution cipher with dynamic key rotation.
 *
 * The cipher shifts each letter by a key offset (0–25).
 * At solar midnight (00:00), the key automatically rotates,
 * simulating the daily Enigma key change that Turing's team at
 * Bletchley Park had to crack each day.
 */
export class CipherEngine {
  constructor() {
    /** @type {number} Current Caesar shift value (1–25) */
    this.currentShift = this._randomShift();

    /** @type {string|null} The current plaintext message */
    this.currentPlaintext = null;

    /** @type {string|null} The current encrypted message */
    this.currentCiphertext = null;

    /** @type {number} How many times the key has rotated */
    this.rotationCount = 0;

    /** @type {string[]} Pool of available messages (shuffled) */
    this._messagePool = [...MESSAGES];
    this._shufflePool();

    /** @type {number} Index into the message pool */
    this._poolIndex = 0;

    /** @type {number} Number of failed attempts on current message */
    this.attempts = 0;

    // Generate the first intercepted message
    this.nextMessage();
  }

  // ──────────────────────────────────────────
  // PUBLIC API
  // ──────────────────────────────────────────

  /**
   * Encrypt plaintext using the current shift key.
   * Only shifts A–Z characters; preserves spaces and punctuation.
   * @param {string} text - Plaintext to encrypt
   * @param {number} shift - Caesar shift offset
   * @returns {string} Encrypted ciphertext
   */
  encrypt(text, shift) {
    return text
      .toUpperCase()
      .split("")
      .map((ch) => {
        if (ch >= "A" && ch <= "Z") {
          const code = ((ch.charCodeAt(0) - 65 + shift) % 26) + 65;
          return String.fromCharCode(code);
        }
        return ch;
      })
      .join("");
  }

  /**
   * Decrypt ciphertext by reversing the shift.
   * @param {string} text - Ciphertext to decrypt
   * @param {number} shift - Caesar shift offset used during encryption
   * @returns {string} Decrypted plaintext
   */
  decrypt(text, shift) {
    return this.encrypt(text, 26 - (shift % 26));
  }

  /**
   * Attempt to decode with a player-provided offset.
   * @param {number} playerShift - The offset the player guesses
   * @returns {{ success: boolean, decoded: string }}
   */
  validate(playerShift) {
    const decoded = this.decrypt(this.currentCiphertext, playerShift);
    const success = decoded === this.currentPlaintext;
    if (!success) {
      this.attempts++;
    }
    return { success, decoded };
  }

  /**
   * Get a live preview of decryption with the given offset.
   * @param {number} shift - The offset to try
   * @returns {string} Preview decoded text
   */
  preview(shift) {
    if (!this.currentCiphertext) return "";
    return this.decrypt(this.currentCiphertext, shift);
  }

  /**
   * Advance to the next intercepted message.
   * Encrypts it with the current shift key.
   */
  nextMessage() {
    if (this._poolIndex >= this._messagePool.length) {
      this._shufflePool();
      this._poolIndex = 0;
    }

    this.currentPlaintext = this._messagePool[this._poolIndex++];
    this.currentCiphertext = this.encrypt(this.currentPlaintext, this.currentShift);
    this.attempts = 0;
  }

  /**
   * Rotate the cipher key — called at solar midnight (00:00).
   * Generates a new random shift and re-encrypts the current message.
   * @returns {{ oldShift: number, newShift: number }}
   */
  rotateKey() {
    const oldShift = this.currentShift;
    this.currentShift = this._randomShift();
    this.rotationCount++;

    // Re-encrypt the current message with the new key
    if (this.currentPlaintext) {
      this.currentCiphertext = this.encrypt(this.currentPlaintext, this.currentShift);
    }

    return { oldShift, newShift: this.currentShift };
  }

  /**
   * Get a hint about the current shift (first letter mapping).
   * @returns {string} Hint string
   */
  getHint() {
    if (!this.currentCiphertext || !this.currentPlaintext) return "";
    // Find first alpha character
    for (let i = 0; i < this.currentPlaintext.length; i++) {
      const plain = this.currentPlaintext[i];
      const cipher = this.currentCiphertext[i];
      if (plain >= "A" && plain <= "Z") {
        return `HINT: '${cipher}' maps to '${plain}'`;
      }
    }
    return "";
  }

  // ──────────────────────────────────────────
  // PRIVATE HELPERS
  // ──────────────────────────────────────────

  /**
   * Generate a random shift between 1 and 25 (never 0, that's no cipher).
   * @returns {number}
   */
  _randomShift() {
    return Math.floor(Math.random() * 25) + 1;
  }

  /**
   * Fisher-Yates shuffle of the message pool.
   */
  _shufflePool() {
    for (let i = this._messagePool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [this._messagePool[i], this._messagePool[j]] = [
        this._messagePool[j],
        this._messagePool[i],
      ];
    }
  }
}
