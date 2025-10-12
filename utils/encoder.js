export function verifyChecksum(iv, ciphertext, receivedChecksum) {
    let checksum = 0;
    
    // Sum all bytes in IV
    for (let i = 0; i < iv.length; i++) {
        checksum += iv[i];
    }
    
    // Sum all bytes in ciphertext
    for (let i = 0; i < ciphertext.length; i++) {
        checksum += ciphertext[i];
    }
    
    // Handle 32-bit overflow
    checksum = checksum >>> 0; // Convert to unsigned 32-bit
    
    console.log("Calculated checksum:", checksum.toString(16));
    console.log("Received checksum:", receivedChecksum.readUInt32LE().toString(16));
    
    return checksum === receivedChecksum.readUInt32LE();
}