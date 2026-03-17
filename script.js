const checkBtn = document.getElementById('check-btn');
const downloadBtn = document.getElementById('download-btn');
const urlInput = document.getElementById('yt-url');
const statusDiv = document.getElementById('status-message');
const optionsArea = document.getElementById('options-area');
const resSelect = document.getElementById('res-select');
const formatSelect = document.getElementById('format-select');
const resContainer = document.getElementById('resolution-container');
const audioSizeInfo = document.getElementById('audio-size-info');

let currentAudioSize = '? MB'; 

formatSelect.addEventListener('change', function() {
    if (['m4a', 'mp3', 'wav'].includes(this.value)) {
        resContainer.style.display = 'none'; 
        audioSizeInfo.style.display = 'block'; 
        audioSizeInfo.innerText = `Estimasi Ukuran Audio: ~${currentAudioSize}`;
    } else {
        resContainer.style.display = 'block';
        audioSizeInfo.style.display = 'none';
    }
});

checkBtn.addEventListener('click', async function() {
    const url = urlInput.value.trim();
    if (!url) return statusDiv.innerHTML = '<span class="error">⚠️ Masukkan link YouTube terlebih dahulu.</span>';

    checkBtn.disabled = true;
    checkBtn.innerHTML = 'Menganalisis... ⏳';
    statusDiv.innerHTML = '';
    optionsArea.style.display = 'none';

    try {
        const response = await fetch(`http://localhost:3000/info?url=${encodeURIComponent(url)}`);
        if (!response.ok) throw new Error('Gagal mengambil data video');
        
        const data = await response.json();
        currentAudioSize = data.audioSizeMB;

        resSelect.innerHTML = '';
        data.resolutions.forEach(res => {
            const option = document.createElement('option');
            option.value = res.height;
            const hdLabel = res.height >= 720 ? ' (HD)' : '';
            option.text = `${res.height}p${hdLabel} — ${res.sizeMB}`;
            resSelect.appendChild(option);
        });

        formatSelect.value = 'mp4';
        resContainer.style.display = 'block';
        audioSizeInfo.style.display = 'none';

        optionsArea.style.display = 'block';
        statusDiv.innerHTML = '<span class="success">✨ Video siap! Silakan sesuaikan unduhan Anda.</span>';

    } catch (error) {
        statusDiv.innerHTML = '<span class="error">❌ Gagal menganalisis. Pastikan link YouTube valid dan publik.</span>';
    } finally {
        checkBtn.disabled = false;
        checkBtn.innerHTML = '<svg width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path></svg> Analisis Link';
    }
});

downloadBtn.addEventListener('click', function() {
    const url = urlInput.value.trim();
    const format = formatSelect.value;
    const res = resSelect.value;

    downloadBtn.disabled = true;
    downloadBtn.innerHTML = 'Menyiapkan File... ⏳';

    const backendURL = `http://localhost:3000/download?url=${encodeURIComponent(url)}&format=${format}&quality=${res}`;
    window.location.href = backendURL;

    setTimeout(() => {
        downloadBtn.disabled = false;
        downloadBtn.innerHTML = '<svg width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"></path></svg> Mulai Unduh';
    }, 3000);
});