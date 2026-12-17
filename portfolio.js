// Optional fixed sky location as [latitude, longitude]. Leave null for local time and sky.
export const skyLocation = null

export const profile = {
  name: 'Praveen',
  role: 'Software Developer',
  intro: 'I build tools for developers and playful experiences for the web.',
  email: '',
  github: '',
  about: 'I like working where engineering meets design. My favorite part of a project is turning a complicated workflow into something that feels simple.',
  notes: 'Start with a small working prototype. Test it with someone who has never seen it. Watch where they pause.',
  updates: ['New on the shelf — a tiny command-line toolkit.', 'Currently exploring lighting and materials in Three.js.'],
  hobbies: 'Away from the keyboard, I enjoy landscape photography, slow mornings with coffee, and collecting records.',
  // Replace these examples with your repositories. Add as many entries as you like.
  projects: [
    {title:'Roomfolio', description:'An interactive portfolio built with Three.js and hand-modeled furniture.', url:''},
    {title:'Branch', description:'A command-line toolkit for switching between Git worktrees.', url:''},
    {title:'Field Notes', description:'A local-first journal for capturing ideas offline.', url:''}
  ]
}

// Put audio files in public/music/ and list them here in playback order.
export const tracks = [
  { title: 'Late Light', artist: 'Room Sessions', file: 'late-light.mp3' },
  { title: 'Blue Hour', artist: 'Room Sessions', file: 'blue-hour.mp3' }
]

// Place your images in public/posters/. The first entry hangs in the study.
export const posters = [
  { title: 'Last Light', file: 'last-light.svg', alt: 'A rust-red sun above waves of cream, sage and deep green.' },
  { title: 'Tidal Rhythm', file: 'tidal-rhythm.svg', alt: 'A crescent moon above a pattern of rippling blue water.' },
  { title: 'Side A', file: 'side-a.svg', alt: 'A black record with an orange center and sweeping golden bands.' }
]

export const posterUrl = poster => import.meta.env.BASE_URL+'posters/'+encodeURIComponent(poster.file)
