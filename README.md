# Taawun Maroc

**Multi-Agent AI Humanitarian Coordination Platform for Post-Disaster Relief in Morocco**

[![Gemini API](https://img.shields.io/badge/Gemini-3.0_Flash-4285F4?logo=google&logoColor=white)](https://ai.google.dev/)
[![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=white)](https://react.dev/)
[![Node.js](https://img.shields.io/badge/Node.js-20+-339933?logo=node.js&logoColor=white)](https://nodejs.org/)

## The Problem

When disasters like earthquakes or floods strike Morocco, citizens struggle to report their needs efficiently. Relief organizations face:

- **Fragmented information** across WhatsApp, social media, phone calls
- **Language barriers** (Darija, Arabic, French, Berber)
- **Duplicate reports** overwhelming coordination centers
- **Manual prioritization** delaying critical responses

## Our Solution

**Taawun Maroc** uses 4 Gemini-powered AI agents to automate humanitarian coordination:

| Agent | Function | Gemini Feature |
|-------|----------|----------------|
| Ingestion | Parse text/audio/images, extract entities | Multimodal |
| Prioritization | Score urgency with Morocco-specific context | Long-context reasoning |
| Matching | Assign volunteers by skill and location | Optimization reasoning |
| Reporting | Generate bilingual reports for authorities | Translation |

## Features

- **Multilingual Input**: Darija, Arabic, French, Berber
- **Voice Recording**: Record needs when typing is not possible
- **GPS Mapping**: Leaflet map with urgency heatmap
- **Real-time AI Processing**: Watch agents work live
- **Priority Dashboard**: Color-coded by urgency
- **Volunteer Matching**: AI-optimized assignments
- **Authority Reports**: Bilingual (FR/AR) summaries

## Quick Start

### Prerequisites

- Node.js 18+
- Gemini API Key ([Get one here](https://aistudio.google.com/app/apikey))

### Installation

```bash
# Clone the repo
git clone https://github.com/yourusername/taawun-maroc.git
cd taawun-maroc

# Install backend dependencies
npm install

# Install frontend dependencies
cd client && npm install && cd ..

# Configure environment
echo "GEMINI_API_KEY=your_api_key_here" > .env
```

### Running

```bash
# Terminal 1: Start backend (port 3001)
npm run dev

# Terminal 2: Start frontend (port 5173)
cd client && npm run dev
```

Open **http://localhost:5173** in your browser.

## Project Structure

```
taawun-maroc/
├── server/
│   ├── index.js              # Express server
│   ├── db.js                 # SQLite database
│   ├── gemini.js             # Gemini SDK client
│   ├── agents/
│   │   ├── ingestion.js      # Agent 1: Parse and dedupe
│   │   ├── prioritization.js # Agent 2: Score urgency
│   │   ├── matching.js       # Agent 3: Volunteer matching
│   │   └── reporting.js      # Agent 4: Generate reports
│   └── routes/
│       ├── needs.js          # /api/needs endpoints
│       ├── volunteers.js     # /api/volunteers endpoints
│       └── reports.js        # /api/reports endpoints
├── client/
│   └── src/
│       ├── App.jsx           # Main routing
│       └── components/
│           ├── Dashboard.jsx      # Prioritized needs
│           ├── MapView.jsx        # Leaflet + heatmap
│           ├── NeedForm.jsx       # Submit needs (text/audio)
│           ├── VolunteerPortal.jsx
│           ├── AdminPanel.jsx     # Reports view
│           └── AgentFlow.jsx      # Agent visualization
└── .env                      # API key (not committed)
```

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/health | Server status |
| POST | /api/needs | Submit new need |
| GET | /api/needs | List prioritized needs |
| GET | /api/needs/geo | GeoJSON for map |
| GET | /api/needs/heatmap | Heatmap data |
| POST | /api/volunteers | Register volunteer |
| POST | /api/volunteers/match | Trigger AI matching |
| POST | /api/reports/generate | Generate report |
| GET | /api/reports/logs | Agent activity logs |

## How the Agents Work

```
Citizen --> Agent 1 (Ingestion) --> Agent 2 (Prioritization) --> Agent 3 (Matching) --> Agent 4 (Reporting)
                |                         |                           |                       |
                v                         v                           v                       v
            Gemini API              Gemini API                  Gemini API              Gemini API
         (Multimodal)           (Long Context)              (Optimization)          (Translation)
```

**Flow:**
1. Citizen submits need (text, audio, or photo)
2. Agent 1 analyzes with Gemini multimodal, extracts entities, deduplicates
3. Agent 2 scores urgency using long-context reasoning over all needs
4. Agent 3 matches volunteers by skill and distance
5. Agent 4 generates bilingual report for authorities

## Morocco-Specific Features

- **Darija understanding**: Recognizes dialect phrases like "khasna lma" (we need water)
- **Location awareness**: Knows douars, seismic zones (Al Haouz, High Atlas)
- **Cultural context**: Built around Taawun (mutual aid) philosophy
- **Bilingual reports**: French for officials, Arabic for community

## Tech Stack

- **Frontend**: React 18, Vite, Tailwind CSS, Leaflet
- **Backend**: Node.js, Express, SQLite
- **AI**: Google Gemini 2.0 Flash API
- **Maps**: OpenStreetMap + Leaflet.heat

## License

MIT License

## Acknowledgments

- Built for the **Gemini API Developer Competition**
- Inspired by the spirit of Moroccan solidarity after the 2023 earthquake
- Taawun means "mutual aid" in Arabic

---

Made with love for Morocco
