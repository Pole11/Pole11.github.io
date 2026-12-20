/*
 * ============================================================
 *  SITE CONFIGURATION
 *  Everything about Riccardo, his projects, friends, colleagues
 *  and family lives here. Edit this file only: both the 3D
 *  "fun mode" and the text "boring mode" read from it.
 *
 *  Person fields (used for friends, colleagues, family, band,
 *  crowd...):
 *    name, description, website (optional),
 *    skinColor, sex ("male" | "female"), height (meters),
 *    eyeColor, hairColor (optional), shirtColor (optional),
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
    email: "riccardo.polelli@mail.polimi.it",
    affiliation: "Politecnico di Milano, DEIB (ANTLab)",
    affiliationUrl: "https://antlab.deib.polimi.it/",
    workingStatus: "Final-year Master's student",
    location: "Milan (20152), Italy",
    // Short personal presentation shown in both modes.
    presentation:
      "Hi! I'm Riccardo. I am a Computer Science and Engineering Master's student. " +
      "I'm working on my thesis, which is about implementing the MRC (Multipath Reliable " +
      "Connection) RDMA protocol on FPGA based SmartNICs. Outside work " +
      "I run with the G.S. Valgerola team, build things out of wood and " +
      "mix live concerts.",
    photo: "assets/photos/me-00.png",  // optional portrait for boring mode, e.g. "assets/me.jpg"
    // How your avatar looks in the 3D world (behind the mixer)
    appearance: {
      skinColor: "#bd854d",
      sex: "male",
      height: 1.80,
      eyeColor: "#3e2800",
      hairColor: "#0b0602",
      shirtColor: "#00ff80"
    },
    links: {
      github: "https://github.com/Pole11",
      linkedin: "",
      strava: "https://www.strava.com/athletes/105660980",
      website: "https://pole11.github.io/"
    }
  },

  // Knowledge / skills, grouped
  knowledge: [
    { area: "Computers", items: ["Linux", "VHDL", "Verilog", "C", "C++ (HLS)", "Java", "Python", "Bash", "Git"] },
    { area: "Languages", items: ["Italian (native)", "English"] }
  ],

  projects: [
    {
      name: "Open MRC",
      description: "Open-source implementation of the Multipath Reliable Connection (MRC) RDMA protocol on FPGA based SmartNICs",
      url: "https://github.com/Pole11/Coyote/tree/mrc",
      tags: ["HW Design", "FPGA", "Data Center Networking"],
      status: "Ongoing"
    },
    {
      name: "Porting FreeRTOS to a Renesas RISC-V board",
      description: "Porting FreeRTOS to an unofficially supported Renesas RISC-V board",
      url: "https://github.com/Pole11/FreeRTOS-Community-Supported-Demos/tree/renesas-risc-v/Renesas-RISC-V-MCU_llvm",
      tags: ["OS", "Microcontrollers"],
      status: "Done"
    },
    {
      name: "Contribution to an MLIR quantum compiler",
      description: "Contributing to the development of a quantum compiler based on MLIR (from SystemVerilog to Quantum Assembly)",
      url: "",
      tags: ["Compiler", "Quantum Computing"],
      status: "Done"
    },
    {
      name: "Smart Glasses PCB and Firmware",
      description: "Development of the PCB for the sensor probe and firmware for a pair of smart glasses",
      url: "",
      tags: ["Embedded Systems", "Wearables", "PCB Design", "Low Power Design"],
      status: "Done"
    }
  ],

  // University studies (boring mode "Studies" tab)
  studies: [
    {
      degree: "Master's degree in Computer Science and Engineering",
      institution: "Politecnico di Milano",
      years: "2024 - 2027",
      description: "Loved the embedded systems, compilers, OS and data center networking courses",
      grade: "???/110"
    },
    {
      degree: "Bachelor's degree in Computer Science and Engineering",
      institution: "Politecnico di Milano",
      years: "2021 - 2024",
      description: "Lots of fun learning how computers work!",
      grade: "99/110"
    }
  ],

  interests: {
    running: {
      team: "G.S. Valgerola",
      teamColors: { main: "#ffd21f", accent: "#1f4fbf" }, // yellow with blue accents
      description:
        "I run with the G.S. Valgerola team. I love middle-distance races! " +
        "The plan is to train every day, but life sometimes gets in the way!",
      pb: { "5k": "18:16", "10k": "38:07" },
      strava: "https://www.strava.com/athletes/105660980"
    },
    woodworking: {
      description:
        "I like building things out of wood. Just a beginner, but loving it!",
      projects: ["Photo frames", "Small book holder"]
    },
    music: {
      description:
        "I mix live concerts: I'm the person behind the desk making the band sound good. " +
        "I enjoy helping my friends who play and sing feel comfortable on stage."
    }
  },

  // Photos with friends for the photo wall. "src" can be a path like
  // "assets/photos/hike.jpg". Leave src empty to show a drawn placeholder.
  photos: [
    { src: "assets/photos/me-01.jpeg", caption: "Me graduating in the bachelor's" },
    { src: "assets/photos/me-02.png", caption: "Rare photo of me running (the photos are rare, not the running!)" },
    { src: "assets/photos/me-00.png", caption: "Me happy after a hike with my friends" },
    { src: "assets/photos/mountains-00.jpeg", caption: "Loving the mountains" },
    { src: "assets/photos/mountains-01.jpeg", caption: "Camping is crazy!" },
    { src: "assets/photos/mooo.jpeg", caption: "We have a new friend" },
  ],

  graduation: {
    title: "Diploma di Laurea",
    degree: "Bachelor's degree in Computer Science and Engineering",
    institution: "Politecnico di Milano",
    date: "September 2024",
    image: ""   // optional scan of the certificate, e.g. "assets/certificate.jpg"
  },

  cv: {
    file: "assets/cv.pdf",
    summary: [
      "Still a student",
      "I love research",
      "Love FPGAs and microcontrollers"
    ]
  },

  laptop: {
    // Optional photo of the back of your laptop. Leave empty to use the drawn version
    // (drawn from your photo: 6 coloured stars top left, "I am a Jesus Follower" sticker bottom right).
    backImage: "",
    stickerText: "I am a Jesus Follower",
    starColors: ["#c9a227", "#6a3fa0", "#2e9a5a", "#2b3a7a", "#d6333f", "#1f6b52"]
  },

  // The fake LLM on the laptop. Questions are matched by keywords (lowercase).
  chat: {
    botName: "PoleGPT",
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
    "Next race: 10k, 17 January 2027",
    "Did I push that commit?",
    "Pace 4:00/km?",
    "Coffee first",
    "Long run on Sunday",
    "Call mum",
    "Ho spento il gas?"
  ],

  family: {
    title: "Family",
    message:
      "Not only work: family comes first. I love spending time with my parents and sister, and I am grateful for their support.",
    members: [
      { name: "Mum", description: "Lovely mum, best chef in the world", skinColor: "#dd924d", sex: "female", height: 1.65, eyeColor: "#5a3b22", hairColor: "#6b4226", shirtColor: "#c94f7c" },
      { name: "Dad", description: "Computer addict", skinColor: "#e8b98e", sex: "male", height: 1.78, eyeColor: "#3b5a7a", hairColor: "#4a4a4a", shirtColor: "#3f7d4f" },
      { name: "Sister", description: "Book lover", skinColor: "#f2c9a0", sex: "female", height: 1.62, eyeColor: "#4a6b3a", hairColor: "#e79653", shirtColor: "#e0a030" }
    ]
  },

  concert: {
    title: "Live mixing",
    // Optional: path to a royalty-free / CC0 track (mp3/ogg). When empty, the site
    // plays an original song generated live in the browser (no copyright).
    audioSrc: "",
    // role: "singer" | "acoustic" | "electric" | "bass" | "keys" | "drums"
    band: [
      { name: "", description: "Lead vocals", skinColor: "#d9a27a", sex: "female", height: 1.68, eyeColor: "#3a2a1a", hairColor: "#a0522d", shirtColor: "#e63946", role: "singer" },
      { name: "", description: "Vocals", skinColor: "#f5d6b8", sex: "female", height: 1.63, eyeColor: "#3b5a7a", hairColor: "#e0c068", shirtColor: "#8e5ac8", role: "singer" },
      { name: "", description: "Acoustic guitar", skinColor: "#e8b98e", sex: "male", height: 1.78, eyeColor: "#5a3b22", hairColor: "#3a2a1c", shirtColor: "#f4f1de", role: "acoustic" },
      { name: "", description: "Electric guitar", skinColor: "#f1c8a5", sex: "male", height: 1.82, eyeColor: "#2e5c8a", hairColor: "#111111", shirtColor: "#222222", role: "electric" },
      { name: "", description: "Bass", skinColor: "#8d5a3b", sex: "male", height: 1.85, eyeColor: "#2a1a10", hairColor: "#111111", shirtColor: "#457b9d", role: "bass" },
      { name: "", description: "Keys", skinColor: "#c68c5c", sex: "female", height: 1.66, eyeColor: "#3a2a1a", hairColor: "#1a1a1a", shirtColor: "#2a9d8f", role: "keys" },
      { name: "", description: "Drums", skinColor: "#f5d0b0", sex: "male", height: 1.76, eyeColor: "#4a6b3a", hairColor: "#6b4226", shirtColor: "#ff6b35", role: "drums" }
    ],
    crowdSize: 12
  },

  // Everyone else standing around in the brain. You cannot talk to them,
  // but clicking shows their name, description and website.
  people: [
    //{ name: "Colleague", description: "", website: "", skinColor: "#f1c8a5", sex: "male", height: 1.76, eyeColor: "#3b5a7a", hairColor: "#5a3d2b", shirtColor: "#4a7fb5", area: "desk" },
    //{ name: "Colleague", description: "Researcher, works on TODO.", website: "https://example.com", skinColor: "#c68c5c", sex: "female", height: 1.66, eyeColor: "#3a2a1a", hairColor: "#1a1a1a", shirtColor: "#8e5ac8", area: "desk" },
    { name: "Gianni Antichi", description: "Professor, Master's Thesis Advisor", website: "https://gianniantichi.github.io/", skinColor: "#f5d6b8", sex: "male", height: 1.74, eyeColor: "#556b2f", hairColor: "#f5d6b8",  beard: "short", beardColor: "#604e3e", shirtColor: "#6d6d6d", area: "desk" }, // "full" | "short" | "moustache" | false
    //{ name: "Costin Raiciu", description: "Professor and supervisor, TODO.", website: "https://cs.pub.ro/team/costin.raiciu", skinColor: "#f5d6b8", sex: "male", height: 1.74, eyeColor: "#556b2f", hairColor: "#bbbbbb", shirtColor: "#6d6d6d", area: "desk" },
    { name: "Gio", description: "Future Olympian", website: "", skinColor: "#e8b98e", sex: "male", height: 1.79, eyeColor: "#3b5a7a", hairColor: "#2d1e12", shirtColor: "#62ff1f", area: "running" },
    { name: "Marco", description: "Kindest person I know", website: "", skinColor: "#e4cdb6", sex: "male", height: 1.90, eyeColor: "#6a4608", hairColor: "#2d1e12", shirtColor: "#ff0000", area: "running" },
    { name: "Gianni", description: "The coach", website: "", skinColor: "#e4cdb6", sex: "male", height: 1.60, eyeColor: "#6a4608", hairColor: "#b8b8b8", shirtColor: "#399340", area: "running" },
    //{ name: "TODO Friend 1", description: "Friend since school. TODO", website: "", skinColor: "#f2c9a0", sex: "female", height: 1.64, eyeColor: "#3b7a5a", hairColor: "#8b4513", shirtColor: "#f4a261", area: "photos" },
    //{ name: "TODO Friend 2", description: "Hiking buddy. TODO", website: "", skinColor: "#a86b45", sex: "male", height: 1.83, eyeColor: "#2a1a10", hairColor: "#111111", shirtColor: "#2a9d8f", area: "photos" },
    //{ name: "TODO Woodworking friend", description: "Taught me how to use a chisel. TODO", website: "", skinColor: "#e8b98e", sex: "male", height: 1.72, eyeColor: "#5a3b22", hairColor: "#777777", shirtColor: "#7a5230", area: "wood" }
  ]
};
