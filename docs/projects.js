// The seven bars, low to high. The page, the shader and the README render all read this list.
const repo = name => `https://github.com/eyalRR/${name}`;
export const BARS = [
  { name: 'Nature Sounds', note: 'דו', semis: 0, stain: '#2f5f78', ink: '#f7f2e6', url: repo('simple-xylophone-web'), text: 'A 3D xylophone and metallophone with holiday songs, recording, and four painted landscapes.' },
  { name: 'Market Bot', note: 'רה', semis: 2, stain: '#3b7f7e', ink: '#f7f2e6', url: repo('Dani-Cohen-FInancial-Bot'), text: 'Analyzes the S&P 500 and NASDAQ-100 and posts charts with AI commentary, in Hebrew.' },
  { name: 'Model Registry', note: 'מי', semis: 4, stain: '#a3b395', ink: '#22302f', url: repo('ai-model-registry'), text: 'Change a model ID once and every running Python and Node app picks it up.' },
  { name: 'Dividends', note: 'פה', semis: 5, stain: '#dcc59c', ink: '#2b3236', url: repo('dividend-analyzer'), text: 'Scores dividend stocks with seven algorithms, from the terminal, a Telegram bot or Excel.' },
  { name: 'Falafel 3D', note: 'סול', semis: 7, stain: '#b98a5c', ink: '#221a14', url: repo('Falafel'), text: 'An adventure game through Jaffa, the Kinneret, Masada and the Kotel.' },
  { name: 'GenAI Course', note: 'לה', semis: 9, stain: '#3b7f7e', ink: '#f7f2e6', url: repo('genai-course'), text: 'From first steps in Python to working with image, audio and video models.' },
  { name: 'Course Site', note: 'סי', semis: 11, stain: '#2f5f78', ink: '#f7f2e6', url: repo('genai-course-landing-page'), text: 'The bilingual landing page for the course, built with Next.js.' },
];
// A uniform bar's pitch goes as 1 / length squared.
export const LENGTHS = BARS.map(b => 2 ** (-b.semis / 24));
