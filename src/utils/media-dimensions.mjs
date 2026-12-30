import { readFileSync } from 'node:fs';

// Reads intrinsic pixel size from image headers so layout can be reserved
// before the file downloads. No native dependencies.
export function readImageSize(filePath) {
    const buf = readFileSync(filePath);
    if (buf.length < 24) return null;

    // PNG
    if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) {
        return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
    }

    // GIF
    if (buf[0] === 0x47 && buf[1] === 0x49 && buf[2] === 0x46) {
        return { width: buf.readUInt16LE(6), height: buf.readUInt16LE(8) };
    }

    // JPEG — scan for a start-of-frame marker
    if (buf[0] === 0xff && buf[1] === 0xd8) {
        let offset = 2;
        while (offset + 9 < buf.length) {
            if (buf[offset] !== 0xff) break;
            const marker = buf[offset + 1];
            if (marker === 0xd8 || marker === 0xd9) {
                offset += 2;
                continue;
            }
            const length = buf.readUInt16BE(offset + 2);
            const isSof =
                marker >= 0xc0 &&
                marker <= 0xcf &&
                marker !== 0xc4 &&
                marker !== 0xc8 &&
                marker !== 0xcc;
            if (isSof) {
                return {
                    height: buf.readUInt16BE(offset + 5),
                    width: buf.readUInt16BE(offset + 7),
                };
            }
            offset += 2 + length;
        }
        return null;
    }

    // WEBP
    if (buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') {
        const format = buf.toString('ascii', 12, 16);
        if (format === 'VP8X' && buf.length >= 30) {
            return {
                width: 1 + buf.readUIntLE(24, 3),
                height: 1 + buf.readUIntLE(27, 3),
            };
        }
        if (format === 'VP8 ' && buf.length >= 30) {
            return {
                width: buf.readUInt16LE(26) & 0x3fff,
                height: buf.readUInt16LE(28) & 0x3fff,
            };
        }
        if (format === 'VP8L' && buf.length >= 25) {
            const bits = buf.readUInt32LE(21);
            return {
                width: (bits & 0x3fff) + 1,
                height: ((bits >> 14) & 0x3fff) + 1,
            };
        }
    }

    return null;
}
