


let player, localVideo, currentSource = 'youtube', duration = 0, lastVolume = 100, updateInterval, currentVideoUrl = '';
const elements = {
    seekBar: document.getElementById('seekBar'),
    volumeSlider: document.getElementById('volumeSlider'),
    playPauseBtn: document.getElementById('playPauseBtn'),
    muteBtn: document.getElementById('muteBtn'),
    overlayPlay: document.getElementById('overlayPlay'),
    currentTime: document.getElementById('currentTime'),
    duration: document.getElementById('duration'),
    speedSelect: document.getElementById('playbackSpeed')
};



document.addEventListener('DOMContentLoaded', () => {
    setupEventListeners();
    elements.volumeSlider.value = 50;
    updateSliderFill(elements.seekBar);
    updateSliderFill(elements.volumeSlider);
    startProgressUpdates();
    addDownloadButton();
});

function addDownloadButton() {
    const controlsBar = document.querySelector('.controls-bar');
    const downloadBtn = document.createElement('button');
    downloadBtn.id = 'downloadBtn';
    downloadBtn.className = 'btn download-btn';
    downloadBtn.innerHTML = '<i class="fas fa-download"></i>';
    downloadBtn.title = 'Download Video';
    downloadBtn.addEventListener('click', downloadVideo);
    controlsBar.appendChild(downloadBtn);
}

function setupEventListeners() {
    document.querySelectorAll('.source-tab').forEach(tab => {
        tab.addEventListener('click', () => switchSource(tab.dataset.source));
    });

    document.getElementById('loadVideoBtn').addEventListener('click', loadYouTubeVideo);
    document.getElementById('youtubeUrl').addEventListener('keypress', (e) => e.key === 'Enter' && loadYouTubeVideo());

    // File input
    document.getElementById('fileInput').addEventListener('change', handleFileSelect);

    // Controls
    elements.playPauseBtn.addEventListener('click', togglePlayPause);
    elements.overlayPlay.addEventListener('click', togglePlayPause);
    elements.muteBtn.addEventListener('click', toggleMute);
    elements.volumeSlider.addEventListener('input', handleVolume);
    elements.seekBar.addEventListener('input', handleSeek);
    elements.speedSelect.addEventListener('change', (e) => {
        const speed = parseFloat(e.target.value);
        currentSource === 'youtube' ? player?.setPlaybackRate(speed) : localVideo && (localVideo.playbackRate = speed);
    });
    document.getElementById('fullscreenBtn').addEventListener('click', toggleFullscreen);

    // Keyboard
    document.addEventListener('keydown', (e) => {
        if (e.code === 'Space' && !e.target.matches('input, select')) e.preventDefault(), togglePlayPause();
        if (e.key === 'ArrowRight' && !e.target.matches('input')) e.preventDefault(), seekRelative(5);
        if (e.key === 'ArrowLeft' && !e.target.matches('input')) e.preventDefault(), seekRelative(-5);
        if (e.key.toLowerCase() === 'm') e.preventDefault(), toggleMute();
        if (e.key.toLowerCase() === 'f') e.preventDefault(), toggleFullscreen();
        if (e.key.toLowerCase() === 'd') e.preventDefault(), downloadVideo();
    });
}

function switchSource(source) {
    currentSource = source;
    document.querySelectorAll('.source-tab').forEach(t => t.classList.toggle('active', t.dataset.source === source));
    document.querySelectorAll('.source-panel').forEach(p => p.classList.toggle('active', p.classList.contains(source + '-panel')));
    
    document.getElementById('player').style.display = source === 'youtube' ? 'block' : 'none';
    document.getElementById('localVideoContainer').style.display = source === 'local' ? 'block' : 'none';
    
    if (source === 'local' && localVideo) localVideo.pause();
    if (source === 'youtube' && player?.pauseVideo) player.pauseVideo();
}

function loadYouTubeVideo() {
    const input = document.getElementById('youtubeUrl').value;
    let videoId = input.length === 11 && !input.includes('/') ? input : input.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([^&?#]+)/)?.[1];
    
    if (!videoId) return alert('Invalid YouTube URL or ID');
    
    if (!window.YT) {
        const tag = document.createElement('script');
        tag.src = 'https://www.youtube.com/iframe_api';
        document.head.appendChild(tag);
        window.onYouTubeIframeAPIReady = () => createPlayer(videoId);
    } else createPlayer(videoId);
    
    currentVideoUrl = `https://www.youtube.com/watch?v=${videoId}`;
    switchSource('youtube');
}

function createPlayer(videoId) {
    player = new YT.Player('player', {
        videoId, width: '100%', height: '100%',
        playerVars: { controls: 0, modestbranding: 1, rel: 0, iv_load_policy: 3 },
        events: {
            onReady: () => {
                duration = player.getDuration();
                elements.duration.textContent = formatTime(duration);
                player.setVolume(elements.volumeSlider.value);
            },
            onStateChange: (e) => {
                elements.playPauseBtn.innerHTML = e.data === YT.PlayerState.PLAYING ? '<i class="fas fa-pause"></i>' : '<i class="fas fa-play"></i>';
                elements.overlayPlay.style.opacity = e.data === YT.PlayerState.PLAYING ? '0' : '1';
                if (e.data === YT.PlayerState.PLAYING) duration = player.getDuration(), elements.duration.textContent = formatTime(duration);
                if (e.data === YT.PlayerState.ENDED) elements.seekBar.value = 100, updateSliderFill(elements.seekBar);
            }
        }
    });
}

function handleFileSelect(e) {
    const file = e.target.files[0];
    if (!file) return;
    
    document.getElementById('fileInfo').textContent = `Selected: ${file.name} (${(file.size / 1024 / 1024).toFixed(2)} MB)`;
    
    localVideo = document.getElementById('localVideo');
    currentVideoUrl = URL.createObjectURL(file);
    localVideo.src = currentVideoUrl;
    localVideo.load();
    
    localVideo.onloadedmetadata = () => {
        duration = localVideo.duration;
        elements.duration.textContent = formatTime(duration);
        localVideo.play().catch(() => {});
    };
    
    localVideo.ontimeupdate = () => {
        elements.currentTime.textContent = formatTime(localVideo.currentTime);
        elements.seekBar.value = (localVideo.currentTime / duration) * 100 || 0;
        updateSliderFill(elements.seekBar);
    };
    
    localVideo.onplay = () => {
        elements.playPauseBtn.innerHTML = '<i class="fas fa-pause"></i>';
        elements.overlayPlay.style.opacity = '0';
    };
    
    localVideo.onpause = localVideo.onended = () => {
        elements.playPauseBtn.innerHTML = '<i class="fas fa-play"></i>';
        elements.overlayPlay.style.opacity = '1';
    };
    
    switchSource('local');
}

function downloadVideo() {
    if (!currentVideoUrl) return alert('No video loaded to download');
    
    if (currentSource === 'youtube') {
        // For YouTube, open download link in new tab (using various services)
        const videoId = currentVideoUrl.split('v=')[1] || currentVideoUrl.split('/').pop();
        const downloadUrl = `https://www.y2mate.com/youtube/${videoId}`;
        window.open(downloadUrl, '_blank');
    } else {
        // For local files, trigger download
        const a = document.createElement('a');
        a.href = currentVideoUrl;
        a.download = document.getElementById('fileInput').files[0]?.name || 'video.mp4';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
    }
}

function togglePlayPause() {
    if (currentSource === 'youtube' && player) {
        player.getPlayerState() === YT.PlayerState.PLAYING ? player.pauseVideo() : player.playVideo();
    } else if (localVideo) {
        localVideo.paused ? localVideo.play() : localVideo.pause();
    }
}

function toggleMute() {
    if (currentSource === 'youtube' && player) {
        if (player.isMuted()) {
            player.unMute();
            player.setVolume(lastVolume);
            elements.muteBtn.innerHTML = '<i class="fas fa-volume-up"></i>';
            elements.volumeSlider.value = lastVolume;
        } else {
            lastVolume = player.getVolume();
            player.mute();
            elements.muteBtn.innerHTML = '<i class="fas fa-volume-mute"></i>';
            elements.volumeSlider.value = 0;
        }
    } else if (localVideo) {
        if (localVideo.muted) {
            localVideo.muted = false;
            localVideo.volume = lastVolume / 100;
            elements.muteBtn.innerHTML = '<i class="fas fa-volume-up"></i>';
            elements.volumeSlider.value = lastVolume;
        } else {
            lastVolume = Math.round(localVideo.volume * 100);
            localVideo.muted = true;
            elements.muteBtn.innerHTML = '<i class="fas fa-volume-mute"></i>';
            elements.volumeSlider.value = 0;
        }
    }
    updateSliderFill(elements.volumeSlider);
}

function handleVolume(e) {
    const vol = parseInt(e.target.value);
    if (currentSource === 'youtube' && player) {
        vol === 0 ? player.mute() : (player.unMute(), player.setVolume(vol));
        elements.muteBtn.innerHTML = vol === 0 ? '<i class="fas fa-volume-mute"></i>' : '<i class="fas fa-volume-up"></i>';
    } else if (localVideo) {
        localVideo.muted = vol === 0;
        localVideo.volume = vol / 100;
        elements.muteBtn.innerHTML = vol === 0 ? '<i class="fas fa-volume-mute"></i>' : '<i class="fas fa-volume-up"></i>';
    }
    lastVolume = vol;
    updateSliderFill(elements.volumeSlider);
}

function handleSeek(e) {
    const seekTime = (e.target.value / 100) * duration;
    if (currentSource === 'youtube' && player) player.seekTo(seekTime, true);
    if (localVideo) localVideo.currentTime = seekTime;
    updateSliderFill(elements.seekBar);
}

function seekRelative(sec) {
    if (currentSource === 'youtube' && player) player.seekTo(player.getCurrentTime() + sec, true);
    if (localVideo) localVideo.currentTime = Math.max(0, Math.min(duration, localVideo.currentTime + sec));
}

function toggleFullscreen() {
    const elem = document.querySelector('.player-card');
    if (!document.fullscreenElement) {
        elem.requestFullscreen().then(() => document.getElementById('fullscreenBtn').innerHTML = '<i class="fas fa-compress"></i>');
    } else {
        document.exitFullscreen().then(() => document.getElementById('fullscreenBtn').innerHTML = '<i class="fas fa-expand"></i>');
    }
}

function startProgressUpdates() {
    setInterval(() => {
        if (currentSource === 'youtube' && player?.getCurrentTime) {
            const current = player.getCurrentTime();
            elements.currentTime.textContent = formatTime(current);
            elements.seekBar.value = (current / duration) * 100 || 0;
            updateSliderFill(elements.seekBar);
        }
    }, 200);
}

function updateSliderFill(s) {
    if (!s) return;
    const p = ((s.value - s.min) / (s.max - s.min)) * 100;
    s.style.background = `linear-gradient(to right, #ff0000 ${p}%, rgba(255,255,255,0.2) ${p}%)`;
}

function formatTime(t) {
    if (isNaN(t) || t < 0) return '0:00';
    const h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), s = Math.floor(t % 60);
    return h > 0 ? `${h}:${m.toString().padStart(2,'0')}:${s.toString().padStart(2,'0')}` : `${m}:${s.toString().padStart(2,'0')}`;
}

// Cleanup
window.addEventListener('beforeunload', () => {
    if (localVideo?.src && currentSource === 'local') URL.revokeObjectURL(localVideo.src);
});