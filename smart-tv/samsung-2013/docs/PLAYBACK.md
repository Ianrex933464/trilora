# Playback and media formats

The player uses the HTML5 `<video>` element of the 2013 Orsay browser. It plays the
`fileUrl` (absolute `url` in the gateway response) of the selected TRILORA item.

## Formats that 2013 Samsung Smart TVs can play

Use these formats for files uploaded to TRILORA if you want to play them on the TV:

| Type | Container | Video codec | Audio codec | Notes |
| --- | --- | --- | --- | --- |
| Video | MP4 | H.264 (AVC), Baseline / Main / High up to level 4.0 | AAC-LC | Best choice. 1080p30 or lower. |
| Video | MP4 / WebM | H.264 | MP3 | OK. |
| Music | MP3 | — | MPEG-1 Layer 3, 128–320 kbps | Best choice. |
| Music | M4A (MP4 audio) | — | AAC-LC | OK. |
| Music | WAV | — | PCM | OK. |
| Image | JPEG / PNG | — | — | JPEG is fastest on the TV. |

## Formats that may not play

| Format | Why |
| --- | --- |
| MKV, AVI, MOV, FLV, 3GP | The HTML5 player on Orsay does not decode these containers. |
| WebM / VP8 / VP9, H.265 (HEVC), AV1 | Not supported on 2013 Orsay hardware decoders. |
| 4K, HDR, 10-bit video | 2013 F-series TVs are Full HD 8-bit. |
| Ogg Vorbis, Opus, FLAC | Not decoded by the 2013 HTML5 player. |
| H.264 with unusual profiles / multiple reference frames | May fail with a decode error. Re-encode to H.264 Main + AAC. |

When a file cannot be played, the app shows an error box with the reason
(network, decode, or unsupported format). Press ENTER to retry or RETURN/STOP to leave.

Quick conversion with ffmpeg:

```bash
# Video -> TV-friendly MP4
ffmpeg -i input.mkv -c:v libx264 -profile:v main -level 4.0 -pix_fmt yuv420p -vf "scale='min(1920,iw)':-2" -c:a aac -b:a 160k -movflags +faststart output.mp4
# Music -> MP3
ffmpeg -i input.flac -c:a libmp3lame -b:a 192k output.mp3
```

## How the player controls map to the remote

| Remote key | Player action |
| --- | --- |
| ENTER | Play / pause; retry after an error |
| PLAY | Play, or pause/resume when already playing |
| PAUSE | Pause |
| STOP | Stop playback and close the player |
| FAST FORWARD | Seek +10 seconds (also RIGHT) |
| REWIND | Seek −10 seconds (also LEFT) |
| RETURN | Close the player and go back to the list |
| EXIT | Close the app |

The player shows a loading spinner until the stream starts, a progress bar with
elapsed/total time, the state text (SE ÎNCARCĂ, PLAY, PAUZĂ, TERMINAT), and an error box
when the TV cannot decode the file or the network fails.

## Seeking

Seeking works only after the TV knows the duration of the file. Orsay fetches MP4 files
better when they have `faststart` (the `moov` atom at the start). Use `-movflags +faststart`
as in the ffmpeg command above. Uploads through the TRILORA website keep the original
file bytes, so re-encode before uploading if seek feels slow.

## What was tested

- Audio playback (MP3) tested in a desktop Chromium browser against the app code:
  play, pause, resume, seek, stop, progress bar, duration.
- Player error box tested with a missing file.
- Video playback on a real 2013 TV: **not tested** in this workspace. The external sample
  MP4 used for the browser test did not decode in the headless browser (codec support
  differs from the TV). Test one H.264/AAC MP4 on your TV before relying on video.
- TLS/HTTPS from the TV firmware: **not tested**. The app uses the 2013 compatibility mode (ASCII JSONP). Supabase still requires TLS 1.2 + SNI. See `TROUBLESHOOTING.md`.
