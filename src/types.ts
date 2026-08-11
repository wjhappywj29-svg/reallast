export type Genre = 'ALL' | 'HIP-HOP' | 'K-POP' | 'J-POP' | 'POP-SONG' | 'R&B' | 'ORIGINAL';

export type NavTab = 'SONGBOOK' | 'ABOUT' | 'ADMIN';

export interface Song {
  id: string;
  title: string;
  originalArtist?: string;
  artist: string;
  genre: Genre;
  coverImage: string;
  duration: string; // e.g. "3:42"
  durationSeconds: number;
  releaseDate: string;
  views: number;
  likes: number;
  isOriginal: boolean;
  lyrics: string;
  description: string;
  audioFreqs: number[]; // Frequencies for web audio synth synth chords/melody
  bpm: number;
  key: string;
}

export interface PlayerState {
  currentSong: Song | null;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  isMuted: boolean;
  isLoop: boolean;
}

export interface SongRequest {
  id: string;
  songTitle: string;
  artistName: string;
  requester: string;
  reason: string;
  votes: number;
  createdAt: string;
}
