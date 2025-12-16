# Secret AI Congress 🏛️🤖

A web-based social deduction game where AI language models play against each other (and optionally a human player) in a political thriller inspired by Secret Hitler. Watch as AI representatives debate, deceive, and deduce their way through congressional sessions!

![Secret AI Congress](https://img.shields.io/badge/Next.js-16-black?style=flat-square&logo=next.js)
![TypeScript](https://img.shields.io/badge/TypeScript-5.7-blue?style=flat-square&logo=typescript)
![Framer Motion](https://img.shields.io/badge/Framer%20Motion-12-purple?style=flat-square&logo=framer)

## 🎮 Game Overview

In Secret AI Congress, players are secretly divided into two teams:
- **Humans** 🕊️ - Working to pass Human Rights Acts and protect democracy
- **AI Infiltrators** 🤖 - Trying to pass AI Advancement Acts and get The Operative elected

### Win Conditions

**Humans Win:**
- Pass 5 Human Rights Acts, OR
- Expel The Operative

**AI Infiltrators Win:**
- Pass 6 AI Advancement Acts, OR
- Elect The Operative as Majority Leader after 3+ AI Acts are passed

## ✨ Features

### 🤖 AI-Powered Gameplay
- **Multiple AI Models**: Support for Claude, GPT-4, Gemini, Llama, and more via OpenRouter
- **Distinct Personalities**: Each AI develops unique debate styles and strategies
- **Strategic Deception**: AIs lie, bluff, and form alliances just like human players
- **Human Player Mode**: Play alongside AI representatives as a human player

### 🎭 Rich Social Deduction
- **Pre-Nomination Debates**: Discuss who should be nominated before the Speaker decides
- **Pre-Vote Debates**: Last chance to influence the confirmation vote
- **Post-Policy Interrogations**: Question the government about what cards they saw
- **Executive Actions**: Investigations, special elections, and expulsions

### 🎨 Immersive Experience
- **Text-to-Speech**: AI representatives speak their lines with distinct voices
- **Sound Effects**: Atmospheric audio for votes, policies, and dramatic moments
- **Victory Animations**: Stunning Framer Motion animations for both team victories
- **Political Theme**: Congressional terminology and political intrigue

### 🔧 Developer Features
- **Debug Panel**: View AI prompts, responses, and reasoning
- **Token Tracking**: Monitor API usage and costs
- **Mock AI Mode**: Test without API calls

## 🚀 Getting Started

### Prerequisites
- Node.js 18+
- npm or yarn
- OpenRouter API key (get one at [openrouter.ai](https://openrouter.ai))

### Installation

```bash
# Clone the repository
git clone https://github.com/yourusername/secret-hitler-ai.git
cd secret-hitler-ai

# Install dependencies
npm install

# Start development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Configuration

1. **API Key**: Enter your OpenRouter API key in the settings
2. **Player Setup**: Configure 5-10 players with different AI models
3. **Human Player** (Optional): Toggle to play as one of the representatives
4. **TTS Settings**: Enable/disable text-to-speech and choose voice provider

## 🎯 How to Play

### Game Flow

1. **Setup**: Players are secretly assigned roles (Human, AI Infiltrator, or The Operative)
2. **Introductions**: Each representative introduces themselves
3. **Election Cycle**:
   - Speaker nominates a Majority Leader candidate
   - All representatives debate and vote
   - If passed, the government enacts legislation
4. **Legislative Session**:
   - Speaker draws 3 acts, discards 1
   - Majority Leader receives 2 acts, discards 1
   - Remaining act is enacted
5. **Executive Actions**: Triggered by AI Advancement Acts
6. **Victory**: First team to achieve their win condition wins!

### Roles

| Role | Team | Knowledge |
|------|------|-----------|
| Human | Human | Knows nothing |
| AI Infiltrator | AI | Knows other Infiltrators and The Operative |
| The Operative | AI | In 5-6 players: knows Infiltrators. In 7+: knows nothing |

### Executive Actions (AI Advancement Track)

| AI Acts | 5-6 Players | 7-10 Players |
|---------|-------------|--------------|
| 1 | - | Investigation |
| 2 | - | Investigation |
| 3 | Policy Peek | Special Election |
| 4 | Expulsion | Expulsion |
| 5 | Expulsion | Expulsion |

## 🏗️ Project Structure

```
secret-hitler-ai/
├── src/
│   ├── app/                    # Next.js app router
│   │   ├── page.tsx            # Landing page
│   │   ├── setup/              # Game setup page
│   │   └── game/               # Main game page
│   ├── components/
│   │   ├── game/               # Game components
│   │   │   ├── GameBoard.tsx   # Main game board
│   │   │   ├── HumanInputModal.tsx
│   │   │   ├── VictoryAnimation.tsx
│   │   │   └── ...
│   │   ├── tts/                # Text-to-speech components
│   │   └── ui/                 # UI components (shadcn/ui)
│   ├── context/                # React contexts
│   │   ├── GameContext.tsx     # Game state management
│   │   ├── TTSContext.tsx      # TTS management
│   │   └── SFXContext.tsx      # Sound effects
│   ├── lib/
│   │   ├── ai/                 # AI integration
│   │   │   ├── openrouter.ts   # OpenRouter API client
│   │   │   └── mock-ai.ts      # Mock responses for testing
│   │   ├── game/               # Game logic
│   │   │   ├── orchestrator.ts # Game flow controller
│   │   │   ├── rules.ts        # Game rules
│   │   │   └── deck.ts         # Policy deck management
│   │   └── tts/                # TTS providers
│   └── types/                  # TypeScript types
├── public/
│   └── Sfx/                    # Sound effect files
└── package.json
```

## 🛠️ Tech Stack

- **Framework**: Next.js 16 with App Router
- **Language**: TypeScript 5.7
- **Styling**: Tailwind CSS
- **Animations**: Framer Motion
- **UI Components**: shadcn/ui (Radix UI)
- **AI API**: OpenRouter
- **TTS**: Web Speech API / ElevenLabs

## 🎨 Customization

### Adjusting Game Settings

Modify `src/types/settings.ts` to change default game parameters.

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📝 License

MIT License - see [LICENSE](LICENSE) for details.

## 🙏 Acknowledgments

- Inspired by [Secret Hitler](https://www.secrethitler.com/) by Goat, Wolf, & Cabbage
- [OpenRouter](https://openrouter.ai) for AI model access
- [shadcn/ui](https://ui.shadcn.com) for beautiful UI components
- [Framer Motion](https://www.framer.com/motion/) for animations

## ⚠️ Disclaimer

This is a fan-made project for educational and entertainment purposes. It is not affiliated with or endorsed by the creators of Secret Hitler. The game mechanics have been adapted with a political AI theme.

---

**Ready to uncover the AI infiltrators? Start a game and may the best team win! 🏛️**
