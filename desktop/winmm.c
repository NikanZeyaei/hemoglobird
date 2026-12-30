// Windows output for desktop/audio.blood: the ALSA calls it imports, over waveOut.
// There is one device, so the handle only records that it opened.
#include <windows.h>
#include <mmsystem.h>
#include <stdint.h>
#include <string.h>

// Four blocks of 512 stereo frames queue 46 ms at 44.1 kHz. waveOut reads a block
// after waveOutWrite returns, so samples are copied into blocks owned here.
#define BLOCKS 4
#define FRAMES 512

static HWAVEOUT out;
static WAVEHDR headers[BLOCKS];
static int16_t blocks[BLOCKS][FRAMES * 2];
static unsigned next;

static int ready(unsigned block) { return !(headers[block].dwFlags & WHDR_INQUEUE); }

int snd_pcm_open(uint64_t *device, const char *name, int stream, int mode) {
    (void)name, (void)stream, (void)mode;
    *device = 1;
    return 0;
}

// The Blood host only asks for signed 16-bit interleaved PCM.
int snd_pcm_set_params(uint64_t device, int format, int access, unsigned channels, unsigned rate,
                       int resample, unsigned latency_us) {
    (void)device, (void)format, (void)access, (void)resample, (void)latency_us;
    WORD frame = (WORD)(channels * 2);
    WAVEFORMATEX wave = { WAVE_FORMAT_PCM, (WORD)channels, rate, rate * frame, frame, 16, 0 };
    if (waveOutOpen(&out, WAVE_MAPPER, &wave, 0, 0, CALLBACK_NULL) != MMSYSERR_NOERROR) return -1;
    for (unsigned i = 0; i < BLOCKS; i++) {
        headers[i].lpData = (LPSTR)blocks[i];
        headers[i].dwBufferLength = sizeof blocks[i];
        if (waveOutPrepareHeader(out, &headers[i], sizeof headers[i]) != MMSYSERR_NOERROR) {
            waveOutClose(out);
            out = NULL;
            return -1;
        }
    }
    return 0;
}

int64_t snd_pcm_avail_update(uint64_t device) {
    (void)device;
    // Blocks finish in the order they were queued, so free ones start at `next`.
    unsigned count = 0;
    while (count < BLOCKS && ready((next + count) % BLOCKS)) count++;
    return (int64_t)count * FRAMES;
}

int64_t snd_pcm_writei(uint64_t device, const int16_t *samples, uint64_t frames) {
    (void)device;
    uint64_t done = 0;
    while (done < frames && ready(next)) {
        uint64_t n = frames - done < FRAMES ? frames - done : FRAMES;
        memcpy(blocks[next], samples + done * 2, n * 4);
        headers[next].dwBufferLength = (DWORD)(n * 4);
        if (waveOutWrite(out, &headers[next], sizeof headers[next]) != MMSYSERR_NOERROR) return -1;
        done += n;
        next = (next + 1) % BLOCKS;
    }
    return (int64_t)done;
}

// A failed waveOut device cannot be resumed, so the game continues silently.
int snd_pcm_recover(uint64_t device, int error, int silent) {
    (void)device, (void)error, (void)silent;
    return -1;
}

int snd_pcm_close(uint64_t device) {
    (void)device;
    if (!out) return 0;
    waveOutReset(out);
    for (unsigned i = 0; i < BLOCKS; i++) waveOutUnprepareHeader(out, &headers[i], sizeof headers[i]);
    waveOutClose(out);
    out = NULL;
    return 0;
}
