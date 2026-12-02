// Offline MP4 exporter: renders frames as fast as the machine allows and encodes them with WebCodecs.
// Inputs: canvas plus a synchronous drawFrame(t) callback and a decoded AudioBuffer.
// Output: a Blob of type video/mp4 (H.264 + AAC), or null when the caller cancels.
// Throws Error with a descriptive message when encoding fails or WebCodecs is unavailable.
(function attachVideoExporter(root) {
  'use strict';

  const VIDEO_CODEC_CANDIDATES = ['avc1.640028', 'avc1.4d0028', 'avc1.42002a'];
  const AUDIO_CODEC = 'mp4a.40.2';
  const KEYFRAME_INTERVAL_SECONDS = 2;
  const MAX_VIDEO_QUEUE = 6;
  const FRAMES_PER_YIELD = 4;
  const AUDIO_CHUNK_SECONDS = 1;
  const MICROSECONDS = 1e6;
  const MAX_AUDIO_CHANNELS = 2;

  function hasWebCodecs() {
    return ['VideoEncoder', 'AudioEncoder', 'VideoFrame', 'AudioData'].every((name) => typeof root[name] === 'function');
  }

  // MessageChannel keeps running in background tabs, unlike setTimeout which is throttled to once per second.
  function yieldToEventLoop() {
    return new Promise((resolve) => {
      const channel = new MessageChannel();
      channel.port1.onmessage = () => {
        channel.port1.close();
        resolve();
      };
      channel.port2.postMessage(0);
    });
  }

  async function findVideoConfig({ width, height, fps, videoBitrate }) {
    for (const codec of VIDEO_CODEC_CANDIDATES) {
      const config = {
        codec,
        width,
        height,
        bitrate: videoBitrate,
        framerate: fps,
        latencyMode: 'quality',
        avc: { format: 'avc' }
      };
      const support = await root.VideoEncoder.isConfigSupported(config);
      if (support.supported) return config;
    }
    return null;
  }

  function buildAudioConfig(audioBuffer, audioBitrate) {
    return {
      codec: AUDIO_CODEC,
      sampleRate: audioBuffer.sampleRate,
      numberOfChannels: Math.min(MAX_AUDIO_CHANNELS, audioBuffer.numberOfChannels),
      bitrate: audioBitrate
    };
  }

  async function isSupported(options) {
    if (!hasWebCodecs() || typeof root.Mp4Muxer !== 'object') return false;
    try {
      const video = await findVideoConfig(options);
      const audio = await root.AudioEncoder.isConfigSupported(buildAudioConfig(options.audioBuffer, options.audioBitrate));
      return Boolean(video) && Boolean(audio.supported);
    } catch (err) {
      return false;
    }
  }

  // Slices the decoded audio into planar AudioData blocks starting at the given sample.
  function createAudioBlock(audioBuffer, channels, startSample, sampleCount) {
    const planar = new Float32Array(sampleCount * channels);
    for (let channel = 0; channel < channels; channel++) {
      const source = audioBuffer.getChannelData(channel).subarray(startSample, startSample + sampleCount);
      planar.set(source, channel * sampleCount);
    }
    return new root.AudioData({
      format: 'f32-planar',
      sampleRate: audioBuffer.sampleRate,
      numberOfFrames: sampleCount,
      numberOfChannels: channels,
      timestamp: Math.round((startSample / audioBuffer.sampleRate) * MICROSECONDS),
      data: planar
    });
  }

  async function render(options) {
    const { canvas, drawFrame, audioBuffer, fps, onProgress, shouldCancel } = options;
    const videoConfig = await findVideoConfig(options);
    if (!videoConfig) throw new Error('H.264 encoder is not available in this browser');
    const audioConfig = buildAudioConfig(audioBuffer, options.audioBitrate);

    const target = new root.Mp4Muxer.ArrayBufferTarget();
    const muxer = new root.Mp4Muxer.Muxer({
      target,
      video: { codec: 'avc', width: options.width, height: options.height },
      audio: { codec: 'aac', numberOfChannels: audioConfig.numberOfChannels, sampleRate: audioConfig.sampleRate },
      fastStart: 'in-memory'
    });

    let encoderError = null;
    const recordError = (source) => (err) => {
      encoderError = new Error(`${source} encoder failed: ${err.message}`);
    };
    const videoEncoder = new root.VideoEncoder({
      output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
      error: recordError('video')
    });
    const audioEncoder = new root.AudioEncoder({
      output: (chunk, meta) => muxer.addAudioChunk(chunk, meta),
      error: recordError('audio')
    });
    videoEncoder.configure(videoConfig);
    audioEncoder.configure(audioConfig);

    const totalFrames = Math.max(1, Math.ceil(audioBuffer.duration * fps));
    const keyframeEvery = fps * KEYFRAME_INTERVAL_SECONDS;
    const samplesPerChunk = Math.round(audioBuffer.sampleRate * AUDIO_CHUNK_SECONDS);
    let audioSampleCursor = 0;
    const startedAt = performance.now();

    // Audio is fed alongside video so both tracks stay interleaved in the muxer.
    const feedAudioUntil = (seconds) => {
      const limit = Math.min(audioBuffer.length, Math.round(seconds * audioBuffer.sampleRate));
      while (audioSampleCursor < limit) {
        const count = Math.min(samplesPerChunk, audioBuffer.length - audioSampleCursor);
        const block = createAudioBlock(audioBuffer, audioConfig.numberOfChannels, audioSampleCursor, count);
        audioEncoder.encode(block);
        block.close();
        audioSampleCursor += count;
      }
    };

    try {
      for (let frameIndex = 0; frameIndex < totalFrames; frameIndex++) {
        if (shouldCancel()) return null;
        if (encoderError) throw encoderError;
        while (videoEncoder.encodeQueueSize > MAX_VIDEO_QUEUE) await yieldToEventLoop();

        drawFrame(frameIndex / fps);
        const frame = new root.VideoFrame(canvas, {
          timestamp: Math.round((frameIndex * MICROSECONDS) / fps),
          duration: Math.round(MICROSECONDS / fps)
        });
        videoEncoder.encode(frame, { keyFrame: frameIndex % keyframeEvery === 0 });
        frame.close();
        feedAudioUntil((frameIndex + 1) / fps + AUDIO_CHUNK_SECONDS);

        if (frameIndex % FRAMES_PER_YIELD === 0) {
          onProgress({ frame: frameIndex + 1, total: totalFrames, elapsedMs: performance.now() - startedAt });
          await yieldToEventLoop();
        }
      }
      feedAudioUntil(audioBuffer.duration);
      await videoEncoder.flush();
      await audioEncoder.flush();
      if (encoderError) throw encoderError;
      muxer.finalize();
      onProgress({ frame: totalFrames, total: totalFrames, elapsedMs: performance.now() - startedAt });
      return new Blob([target.buffer], { type: 'video/mp4' });
    } finally {
      if (videoEncoder.state !== 'closed') videoEncoder.close();
      if (audioEncoder.state !== 'closed') audioEncoder.close();
    }
  }

  root.VideoExporter = { isSupported, render };
})(typeof globalThis !== 'undefined' ? globalThis : this);
