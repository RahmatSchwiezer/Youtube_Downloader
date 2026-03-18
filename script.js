const checkBtn = document.getElementById('check-btn');
const downloadBtn = document.getElementById('download-btn');
const urlInput = document.getElementById('yt-url');
const pasteBtn = document.getElementById('paste-btn');
const statusDiv = document.getElementById('status-message');
const optionsArea = document.getElementById('options-area');
const resSelect = document.getElementById('res-select');
const formatSelect = document.getElementById('format-select');
const resContainer = document.getElementById('resolution-container');
const audioSizeInfo = document.getElementById('audio-size-info');

let currentAudioSize = '? MB'; 

// Fitur Paste Otomatis
pasteBtn.addEventListener('click', async () => {
    try {
        const text = await navigator.clipboard.readText();
        if(text) {
            urlInput.value = text;
            // Animasi kecil pas sukses paste
            pasteBtn.innerHTML = '✅';
            setTimeout(() => {
                pasteBtn.innerHTML = '<svg width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"></path></svg>';
            }, 1500);
        }
    } catch (err) {
        alert('Browsernya butuh izin dulu buat paste otomatis. Coba tahan dan paste manual ya!');
    }
});

formatSelect.addEventListener('change', function() {
    if (['m4a', 'mp3', 'wav'].includes(this.value)) {
        resContainer.style.display = 'none'; 
        audioSizeInfo.style.display = 'block'; 
        audioSizeInfo.innerText = `Bakal ngabisin kuota: ~${currentAudioSize}`;
    } else {
        resContainer.style.display = 'block';
        audioSizeInfo.style.display = 'none';
    }
});

checkBtn.addEventListener('click', async function() {
    const url = urlInput.value.trim();
    if (!url) return statusDiv.innerHTML = '<span class="error">⚠️ Eh, link YouTube-nya kelupaan dimasukin tuh!</span>';

    checkBtn.disabled = true;
    checkBtn.innerHTML = 'Lagi ngecek link... ⏳';
    statusDiv.innerHTML = '';
    optionsArea.style.display = 'none';

    try {
        const response = await fetch('/info?url=' + encodeURIComponent(url));
        if (!response.ok) throw new Error('Gagal');
        
        const data = await response.json();
        currentAudioSize = data.audioSizeMB;

        resSelect.innerHTML = '';
        data.resolutions.forEach(res => {
            const option = document.createElement('option');
            option.value = res.height;
            const hdLabel = res.height >= 720 ? ' (Jernih)' : '';
            option.text = `${res.height}p${hdLabel} — ${res.sizeMB}`;
            resSelect.appendChild(option);
        });

        formatSelect.value = 'mp4';
        resContainer.style.display = 'block';
        audioSizeInfo.style.display = 'none';

        optionsArea.style.display = 'block';
        statusDiv.innerHTML = '<span class="success">✨ Mantap, videonya ketemu! Tinggal sesuaikan aja.</span>';

    } catch (error) {
        statusDiv.innerHTML = '<span class="error">❌ Gagal euy. Coba cek lagi link-nya valid atau nggak.</span>';
    } finally {
        checkBtn.disabled = false;
        checkBtn.innerHTML = '<svg width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path></svg> Cek Link';
    }
});

downloadBtn.addEventListener('click', function() {
    const url = urlInput.value.trim();
    const format = formatSelect.value;
    const res = resSelect.value;

    downloadBtn.disabled = true;
    downloadBtn.innerHTML = 'Bentar, lagi diracik file-nya... ⏳';

    const backendURL = `/download?url=${encodeURIComponent(url)}&format=${format}&quality=${res}`;
    window.location.href = backendURL;

    setTimeout(() => {
        downloadBtn.disabled = false;
        downloadBtn.innerHTML = '<svg width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"></path></svg> Gas Download!';
    }, 4000);
});
