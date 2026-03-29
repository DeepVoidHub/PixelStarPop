# 🌠 Pixel Star Pop

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![React](https://img.shields.io/badge/React-19.0-blue.svg)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-blue.svg)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-Latest-646CFF.svg)](https://vitejs.dev/)

**Pixel Star Pop** is a premium, neo-retro arcade bubble shooter that captures the magic of 1990s classics like *Puzzle Bobble* and reimagines them with modern RPG-lite progression, procedural levels, and high-fidelity chiptune aesthetics.

![Pixel Star Pop Hero](./GT/Pixel%20start%20pop3.png)

---

## 🕹️ The Experience

Step into a world of vibrant nebulae and pixel-perfect precision. **Pixel Star Pop** isn't just a matching game—it's a journey through the cosmos powered by a custom-built physics engine and a deep progression system.

### ✨ Key Features

- **📺 Neo-Retro Aesthetics**: Experience "true-to-era" 90s arcade visuals with simulated **CRT scanline filters**, dithered shading, and a curated retro color palette.
- **🚀 Nebula Engine**: A high-performance, custom-built calculation engine that handles real-time bubble physics, multi-layered parallax backgrounds, and complex collision detection with zero overhead.
- **🗺️ Infinite Map System**: Navigate the "Void Walker" map featuring procedural world biomes like **Deep Space**, **Magma Nebula**, and **Bio Sector**.
- **🧠 Advanced Hint AI**: State-of-the-art "Balancer AI" that analyzes the board to provide strategic shot suggestions when you're in a tight spot.
- **📈 RPG Progression**: Unlock over 50 unique skins, upgrade your abilities in the **Skill Tree**, and battle massive **Themed Bosses** with unique phase-based mechanics.
- **🏆 Daily Challenges & Quests**: Keep the streak alive with a robust questing system, daily login rewards, and a high-stakes wheel spin for mythic items.

---

## 📸 Screenshots

<p align="center">
  <img src="./GT/Pixel_Star_Pop.jpg" width="45%" alt="Gameplay Action" />
  <img src="./GT/Pixel_Star_Pop2.jpg" width="45%" alt="Main Menu" />
</p>

---

## 🛠️ Technical Stack

Built with a focus on performance, scalability, and cross-platform compatibility:

- **Frontend**: [React 19](https://react.dev/) (Hooks, Refs, and forwardRef patterns)
- **Language**: [TypeScript](https://www.typescriptlang.org/) for type-safe game logic
- **State Management**: [Zustand](https://github.com/pmndrs/zustand) for lightweight, reactive game state
- **Styling**: [Tailwind CSS](https://tailwindcss.com/) with custom retro-themed utility classes
- **Build System**: [Vite](https://vitejs.dev/) for ultra-fast HMR and production builds
- **Mobile Support**: Fully responsive design with [Capacitor](https://capacitorjs.com/) compatibility for iOS and Android deployment

---

## 🚀 Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) (v18.x or higher)
- [npm](https://www.npmjs.com/) or [yarn](https://yarnpkg.com/)

### Installation

1. **Clone the Repository**
   ```bash
   git clone https://github.com/[your-username]/pixel-star-pop.git
   cd pixel-star-pop
   ```

2. **Install Dependencies**
   ```bash
   npm install
   ```

3. **Launch Development Server**
   ```bash
   npm run dev
   ```

---

## 🏗️ Project Architecture

```text
PixelStarPop/
├── components/        # Game UI and Core Engine (NebulaBubbleEngine.tsx)
├── store/             # Zustand state stores (tutorial, skills, tasks)
├── utils/             # Manager classes (Sound, Haptics, Save, AI)
├── hooks/             # Custom game hooks (Quality, Portal, Quests)
├── types.ts           # Global TypeScript definitions
├── constants.ts       # Game balance and visual constants
└── main.tsx           # Application entry point
```

### 🔩 The Nebula Engine
The engine uses high-performance **Object Pooling** for particles and projectiles, ensuring that even during intense chain reactions, the game maintains a stable 60 FPS on both mobile and desktop. Rendering is performed via a layered HTML5 Canvas approach, separating background stars, the bubble grid, and the UI for optimal draw calls.

---

## 🤝 Contributing

We welcome contributions from the community! Whether it's a new world biome, a boss mechanic, or performance optimizations:

1. Fork the project.
2. Create your Feature Branch (`git checkout -b feature/AmazingFeature`).
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`).
4. Push to the Branch (`git push origin feature/AmazingFeature`).
5. Open a Pull Request.

---

## ⚖️ License

Distributed under the **MIT License**. See `LICENSE` for more information.

---

<p align="center">
  Developed with ❤️ 
</p>
