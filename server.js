const express = require('express');
const cors = require('cors');
const youtubedl = require('youtube-dl-exec');
const fs = require('fs'); // Modul bawaan Node.js untuk baca/tulis file
const path = require('path'); // Modul bawaan Node.js untuk mengatur lokasi file

const app = express();
const PORT = 3000;

app.use(cors());

// Jalur Info Resolusi
app.get('/info', async (req, res) => {
    try {
        const videoURL = req.query.url;
        if (!videoURL) return res.status(400).send('URL kosong');

        const info = await youtubedl(videoURL, { dumpJson: true, noWarnings: true });
        
        const audioFormats = info.formats.filter(f => f.vcodec === 'none' && (f.filesize || f.filesize_approx));
        let bestAudioSize = 0;
        if (audioFormats.length > 0) {
            bestAudioSize = Math.max(...audioFormats.map(f => f.filesize || f.filesize_approx || 0));
        }

        const audioSizeMB = bestAudioSize > 0 ? (bestAudioSize / (1024 * 1024)).toFixed(1) + ' MB' : '? MB';

        const resMap = new Map();
        info.formats.forEach(f => {
            if (f.vcodec !== 'none' && f.height) {
                const vSize = f.filesize || f.filesize_approx || 0;
                if (!resMap.has(f.height) || resMap.get(f.height) < vSize) {
                    resMap.set(f.height, vSize);
                }
            }
        });

        const resolutions = Array.from(resMap.entries())
            .map(([height, videoSize]) => {
                const totalBytes = videoSize > 0 ? (videoSize + bestAudioSize) : 0;
                const sizeMB = totalBytes > 0 ? (totalBytes / (1024 * 1024)).toFixed(1) + ' MB' : '? MB';
                return { height, sizeMB };
            })
            .sort((a, b) => b.height - a.height);

        res.json({ resolutions, audioSizeMB });
    } catch (error) {
        console.error(error);
        res.status(500).send('Gagal mengambil info video');
    }
});

// Jalur Download yang Sudah Diperbaiki (Anti-Bisu)
app.get('/download', async (req, res) => {
    let tempFilePath = ''; // Variabel untuk menyimpan lokasi file sementara
    
    try {
        const videoURL = req.query.url;
        const format = req.query.format;
        const quality = req.query.quality;

        if (!videoURL) return res.status(400).send('URL kosong.');

        const info = await youtubedl(videoURL, { dumpJson: true, noWarnings: true });
        const title = info.title.replace(/[^\w\s]/gi, ''); 

        let ytDlpFormat = 'best';
        let fileExtension = format;

        if (['mp4', 'webm', 'mkv'].includes(format)) {
            ytDlpFormat = `bestvideo[height<=${quality}][ext=${format}]+bestaudio/best`;
        } else if (['m4a', 'mp3', 'wav'].includes(format)) {
            fileExtension = format === 'mp3' || format === 'wav' ? format : 'm4a';
            ytDlpFormat = 'bestaudio/best'; 
        } else {
            return res.status(400).send('Format tidak didukung.');
        }

        // Membuat nama file sementara yang unik
        const tempFileName = `temp_${Date.now()}.${fileExtension}`;
        tempFilePath = path.join(__dirname, tempFileName);

        const options = { 
            format: ytDlpFormat, 
            output: tempFilePath, // FIX: Simpan ke file sementara dulu, bukan langsung di-stream!
            noWarnings: true
        };

        if (['mp3', 'wav'].includes(format)) {
            options.extractAudio = true;
            options.audioFormat = format;
        }

        console.log(`\n⏳ Mengunduh & menggabungkan: ${title}...`);
        
        // Server menunggu proses download dan penggabungan suara+gambar selesai
        await youtubedl(videoURL, options);
        
        console.log(`✅ Selesai! Mengirim file ke browser...`);

        // Mengirim file utuh ke pengguna
        res.download(tempFilePath, `${title}.${fileExtension}`, (err) => {
            // Setelah file sukses terkirim, HAPUS file sementaranya
            if (fs.existsSync(tempFilePath)) {
                fs.unlinkSync(tempFilePath);
                console.log(`🗑️ File sementara dihapus dari server.`);
            }
        });

    } catch (error) {
        console.error("Error Detail:", error);
        // Hapus file sementara jika di tengah jalan terjadi error
        if (tempFilePath && fs.existsSync(tempFilePath)) {
            fs.unlinkSync(tempFilePath);
        }
        if (!res.headersSent) {
            res.status(500).send('Terjadi kesalahan saat mengunduh.');
        }
    }
});

app.listen(PORT, () => console.log(`Server Pro berjalan di http://localhost:${PORT}`));