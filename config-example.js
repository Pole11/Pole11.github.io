/*
 * ============================================================
 *  SITE CONFIGURATION
 *  Everything about Riccardo, his projects, friends, colleagues
 *  and family lives here. Edit this file only: both the 3D
 *  "fun mode" and the text "boring mode" read from it.
 *
 *  Anything marked  TODO  or  // GUESS  is placeholder data
 *  written by Claude and must be replaced with real information.
 *
 *  Person fields (used for friends, colleagues, family, band,
 *  crowd...):
 *    name, description, website (optional),
 *    skinColor, sex ("male" | "female"), height (meters),
 *    eyeColor, hairColor (optional), shirtColor (optional),
 *    beard (optional): "full" | "short" | "moustache" | false,
 *    beardColor (optional, defaults to hairColor),
 *    area (where they stand in the 3D world):
 *      "desk" | "running" | "photos" | "family" | "concert" | "wood" | "center"
 *
 *  Answers in chat.qa can use {placeholders} with any path in this
 *  file, e.g. {me.name}, {me.location}, {interests.running.pb.10k}.
 * ============================================================
 */
window.SITE_CONFIG = {
  me: {
    name: "Riccardo",
    surname: "Polelli",
    email: "TODO.your.email@example.com",            // TODO real email
    affiliation: "TODO University – Department of …",  // TODO
    affiliationUrl: "https://example.com",             // TODO
    workingStatus: "TODO e.g. Student / PhD student / Software engineer", // TODO
    location: "TODO City, Italy",                       // TODO
    // Short personal presentation shown in both modes.
    presentation:
      "Hi! I'm Riccardo. TODO: write a few sentences about who you are, " +
      "what you study or work on, and what makes you curious. Outside work " +
      "I run with the G.S. Valgerola team, build things out of wood and " +
      "mix live concerts. On clear nights I look at the stars.",
    photo: "",  // optional portrait for boring mode, e.g. "assets/me.jpg"
    // How your avatar looks in the 3D world (behind the mixer)
    appearance: {                                       // GUESS, all values
      skinColor: "#f2c9a0",
      sex: "male",
      height: 1.80,
      eyeColor: "#4a6b3a",
      hairColor: "#3a2a1c",
      shirtColor: "#222831",
      beard: false,          // "full" | "short" | "moustache" | false
      beardColor: "#3a2a1c"
    },
    links: {
      github: "https://github.com/Pole11",
      linkedin: "",                                     // TODO optional
      strava: "https://www.strava.com/athletes/TODO",   // TODO
      website: ""
    }
  },

  // Knowledge / skills, grouped
  knowledge: [                                           // GUESS, all of it
    { area: "Programming", items: ["JavaScript", "Python", "C", "TODO"] },
    { area: "Web & 3D", items: ["HTML/CSS", "Three.js", "TODO"] },
    { area: "Audio", items: ["Live sound mixing", "TODO"] },
    { area: "Languages", items: ["Italian (native)", "English"] }
  ],

  projects: [                                            // TODO replace all
    {
      name: "This website",
      description: "A walkable 3D brain built with Three.js, plus a boring text version.",
      url: "https://github.com/Pole11",
      tags: ["Three.js", "JavaScript"],
      status: "Ongoing"
    },
    {
      name: "TODO Project two",
      description: "TODO one-line description of the project.",
      url: "",
      tags: ["TODO"],
      status: "Done"
    },
    {
      name: "TODO Project three",
      description: "TODO one-line description of the project.",
      url: "",
      tags: ["TODO"],
      status: "Ongoing"
    }
  ],

  // University studies (boring mode "Studies" tab)
  studies: [                                             // TODO replace all
    {
      degree: "TODO Master's degree in …",
      institution: "TODO University",
      years: "20XX – present",
      description: "TODO what you study, thesis topic, favourite courses.",
      grade: ""
    },
    {
      degree: "TODO Bachelor's degree in …",
      institution: "TODO University",
      years: "20XX – 20XX",
      description: "TODO thesis title and topic.",
      grade: "TODO 110/110"
    }
  ],

  interests: {
    running: {
      team: "G.S. Valgerola",
      teamColors: { main: "#ffd21f", accent: "#1f4fbf" }, // yellow with blue accents
      description:
        "I run with the G.S. Valgerola team. TODO: favourite races, how often you train, " +
        "trail or road, what running means to you.",
      pb: { "5k": "TODO", "10k": "TODO", "half marathon": "TODO" }, // TODO personal bests
      strava: "https://www.strava.com/athletes/TODO"     // TODO
    },
    woodworking: {
      description:
        "I like building things out of wood. TODO: what you build, your favourite tools, a project you are proud of.",
      projects: ["TODO a shelf", "TODO a cutting board"]
    },
    music: {
      description:
        "I mix live concerts: I'm the person behind the desk making the band sound good. " +
        "TODO: venues, bands, gear you love."
    },
    astronomy: {
      description:
        "I love astronomy: on clear nights I point a telescope at the sky. " +
        "TODO: your telescope, favourite objects, dark-sky spots.",
      favourites: ["TODO Saturn's rings", "TODO the Moon", "TODO star clusters"],
      // text shown at the bottom while looking through the telescope in the 3D brain
      telescopeCaption: "Saturn, the Moon and a star cluster. Drag to look around."
    }
  },

  // Photos with friends for the photo wall. "src" can be a path like
  // "assets/photos/hike.jpg". Leave src empty to show a drawn placeholder.
  photos: [                                              // TODO real photos
    { src: "", caption: "TODO Mountain trip with friends" },
    { src: "", caption: "TODO Race day with the team" },
    { src: "", caption: "TODO Dinner with friends" },
    { src: "", caption: "TODO Summer holidays" },
    { src: "", caption: "TODO Concert night" }
  ],

  graduation: {                                          // TODO
    title: "Diploma di Laurea",
    degree: "TODO Bachelor's degree in …",
    institution: "TODO University",
    date: "TODO 20XX",
    image: ""   // optional scan of the certificate, e.g. "assets/certificate.jpg"
  },

  cv: {
    file: "assets/cv-placeholder.pdf",                   // TODO replace with your real CV
    summary: [
      "TODO Current position at TODO",
      "TODO Degree at TODO University",
      "TODO Key skill or achievement"
    ]
  },

  laptop: {
    // Optional photo of the back of your laptop. Leave empty to use the drawn version
    // (drawn from your photo: 6 coloured stars top left, "I am a JESUS follower" sticker bottom right).
    backImage: "",
    stickerText: "I am a Jesus Follower",
    starColors: ["#c9a227", "#6a3fa0", "#2e9a5a", "#2b3a7a", "#d6333f", "#1f6b52"]
  },

  // The fake LLM on the laptop. Questions are matched by keywords (lowercase).
  chat: {
    botName: "BrainGPT",
    greeting: "Hi! I'm a tiny assistant living in {me.name}'s laptop. Ask me something about him.",
    suggestions: [
      "Who are you?",
      "Where do you live?",
      "Where do you study or work?",
      "What are you working on?",
      "How fast do you run a 10k?"
    ],
    qa: [
      { keywords: ["who are you", "who is", "who am i", "your name", "about you", "introduce"],
        answer: "This is {me.name} {me.surname}. {me.workingStatus} at {me.affiliation}." },
      { keywords: ["live", "where are you from", "city", "home town", "hometown"],
        answer: "{me.name} lives in {me.location}." },
      { keywords: ["study", "studies", "work", "university", "job", "affiliation", "department"],
        answer: "{me.name} is at {me.affiliation} ({me.workingStatus})." },
      { keywords: ["working on", "projects", "project", "building"],
        answer: "Right now: {projects.0.name}: {projects.0.description} Check the projects list for more." },
      { keywords: ["10k", "10 k", "ten k", "10km", "10 km"],
        answer: "{me.name}'s 10k personal best is {interests.running.pb.10k}. He runs for {interests.running.team}." },
      { keywords: ["5k", "5 k", "5km", "5 km"],
        answer: "5k personal best: {interests.running.pb.5k}." },
      { keywords: ["half", "marathon"],
        answer: "Half marathon personal best: {interests.running.pb.half marathon}." },
      { keywords: ["run", "running", "strava", "team", "valgerola"],
        answer: "He runs with {interests.running.team}. Follow him on Strava: {interests.running.strava}" },
      { keywords: ["wood", "woodworking", "carpentry"],
        answer: "{interests.woodworking.description}" },
      { keywords: ["music", "mix", "mixer", "concert", "sound"],
        answer: "{interests.music.description}" },
      { keywords: ["email", "mail", "contact", "reach"],
        answer: "Write to {me.email}, or open the Mail app at the top of this screen." },
      { keywords: ["cv", "resume", "curriculum"],
        answer: "His CV is the paper lying on the desk next to me. Click it to download it." },
      { keywords: ["faith", "jesus", "sticker", "christian"],
        answer: "Yes, that's the sticker on the back of this laptop: \"I am a Jesus Follower\"." },
      { keywords: ["hello", "hi", "hey", "ciao"],
        answer: "Ciao! Ask me who {me.name} is, where he lives, or how fast he runs." }
    ],
    fallback: "I'm a very small brain, I only know a few things about {me.name}. Try one of the suggested questions, or send him an email from the Mail app."
  },

  // Random thoughts floating around the brain
  thoughts: [
    "Next race: TODO",
    "Did I push that commit?",
    "Pace 4:00/km?",
    "Fix the mix: more vocals",
    "Sand with 240 grit",
    "Coffee first",
    "TODO thesis deadline",
    "Long run on Sunday",
    "Thank you, Lord",
    "Call mum"
  ],

  family: {
    title: "Family",
    message:
      "Not only work: family comes first. TODO: a line about your family.",
    members: [                                           // GUESS / TODO all
      { name: "TODO Mum", description: "TODO", skinColor: "#f0c49b", sex: "female", height: 1.65, eyeColor: "#5a3b22", hairColor: "#6b4226", shirtColor: "#c94f7c" },
      { name: "TODO Dad", description: "TODO", skinColor: "#e8b98e", sex: "male", height: 1.78, eyeColor: "#3b5a7a", hairColor: "#4a4a4a", shirtColor: "#3f7d4f", beard: "moustache", beardColor: "#5a5a5a" },
      { name: "TODO Sibling", description: "TODO", skinColor: "#f2c9a0", sex: "female", height: 1.62, eyeColor: "#4a6b3a", hairColor: "#2d1e12", shirtColor: "#e0a030" }
    ]
  },

  concert: {
    title: "Live mixing",
    // Optional: path to a royalty-free / CC0 track (mp3/ogg). When empty, the site
    // plays an original song generated live in the browser (no copyright).
    audioSrc: "",
    // role: "singer" | "acoustic" | "electric" | "bass" | "keys" | "drums"
    band: [                                              // GUESS / TODO names
      { name: "TODO Singer 1", description: "Lead vocals", skinColor: "#d9a27a", sex: "female", height: 1.68, eyeColor: "#3a2a1a", hairColor: "#a0522d", shirtColor: "#e63946", role: "singer" },
      { name: "TODO Singer 2", description: "Vocals", skinColor: "#f5d6b8", sex: "female", height: 1.63, eyeColor: "#3b5a7a", hairColor: "#e0c068", shirtColor: "#8e5ac8", role: "singer" },
      { name: "TODO Acoustic guitar", description: "Acoustic guitar", skinColor: "#e8b98e", sex: "male", height: 1.78, eyeColor: "#5a3b22", hairColor: "#3a2a1c", shirtColor: "#f4f1de", role: "acoustic" },
      { name: "TODO Electric guitar", description: "Electric guitar", skinColor: "#f1c8a5", sex: "male", height: 1.82, eyeColor: "#2e5c8a", hairColor: "#111111", shirtColor: "#222222", role: "electric" },
      { name: "TODO Bassist", description: "Bass", skinColor: "#8d5a3b", sex: "male", height: 1.85, eyeColor: "#2a1a10", hairColor: "#111111", shirtColor: "#457b9d", role: "bass" },
      { name: "TODO Keyboards", description: "Keys", skinColor: "#c68c5c", sex: "female", height: 1.66, eyeColor: "#3a2a1a", hairColor: "#1a1a1a", shirtColor: "#2a9d8f", role: "keys" },
      { name: "TODO Drummer", description: "Drums", skinColor: "#f5d0b0", sex: "male", height: 1.76, eyeColor: "#4a6b3a", hairColor: "#6b4226", shirtColor: "#ff6b35", role: "drums" }
    ],
    crowdSize: 18
  },

  // Everyone else standing around in the brain. You cannot talk to them,
  // but clicking shows their name, description and website.
  people: [                                              // TODO replace all
    { name: "TODO Colleague 1", description: "PhD student in the department, works on TODO.", website: "https://example.com", skinColor: "#f1c8a5", sex: "male", height: 1.76, eyeColor: "#3b5a7a", hairColor: "#5a3d2b", shirtColor: "#4a7fb5", area: "desk" },
    { name: "TODO Colleague 2", description: "Researcher, works on TODO.", website: "https://example.com", skinColor: "#c68c5c", sex: "female", height: 1.66, eyeColor: "#3a2a1a", hairColor: "#1a1a1a", shirtColor: "#8e5ac8", area: "desk" },
    { name: "TODO Professor", description: "Professor and supervisor, TODO.", website: "https://example.com", skinColor: "#f5d6b8", sex: "male", height: 1.74, eyeColor: "#556b2f", hairColor: "#bbbbbb", shirtColor: "#6d6d6d", beard: "full", beardColor: "#d0d0d0", area: "desk" },
    { name: "TODO Running friend", description: "Teammate at G.S. Valgerola.", website: "", skinColor: "#e8b98e", sex: "male", height: 1.79, eyeColor: "#3b5a7a", hairColor: "#2d1e12", shirtColor: "#ffd21f", area: "running" },
    { name: "TODO Friend 1", description: "Friend since school. TODO", website: "", skinColor: "#f2c9a0", sex: "female", height: 1.64, eyeColor: "#3b7a5a", hairColor: "#8b4513", shirtColor: "#f4a261", area: "photos" },
    { name: "TODO Friend 2", description: "Hiking buddy. TODO", website: "", skinColor: "#a86b45", sex: "male", height: 1.83, eyeColor: "#2a1a10", hairColor: "#111111", shirtColor: "#2a9d8f", area: "photos" },
    { name: "TODO Woodworking friend", description: "Taught me how to use a chisel. TODO", website: "", skinColor: "#e8b98e", sex: "male", height: 1.72, eyeColor: "#5a3b22", hairColor: "#777777", shirtColor: "#7a5230", beard: "short", beardColor: "#5c4a3a", area: "wood" }
  ]
};
