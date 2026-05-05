document.getElementById('request-btn').addEventListener('click', async () => {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    stream.getTracks().forEach(track => track.stop());
    document.getElementById('success-msg').style.display = 'block';
    document.getElementById('error-msg').style.display = 'none';
  } catch (err) {
    console.error('Error accessing microphone:', err);
    document.getElementById('error-msg').style.display = 'block';
    document.getElementById('success-msg').style.display = 'none';
  }
});
