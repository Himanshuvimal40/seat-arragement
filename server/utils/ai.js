import dotenv from 'dotenv';
dotenv.config();

/**
 * Regex-based backup parser for common commands
 * This handles the spec-defined example queries offline/without api keys
 */
const parseLocalCommand = (prompt) => {
  const query = prompt.toLowerCase().trim();

  // 1. Swap seats of X and Y
  // "Swap seats of Rahul and Anjali"
  if (query.includes('swap')) {
    const swapRegex = /swap\s+(?:seats?\s+of\s+)?([\w\s]+?)\s+and\s+([\w\s]+)/i;
    const match = prompt.match(swapRegex);
    if (match) {
      return {
        action: 'swap',
        employee: match[1].trim(),
        employee2: match[2].trim()
      };
    }
  }

  // 2. Move X from Y to Z
  // "Move Rahul from A2 to B4"
  if (query.includes('move') && query.includes('from') && query.includes('to')) {
    const moveRegex = /move\s+([\w\s]+?)\s+from\s+([a-eA-E][1-4])\s+to\s+([a-eA-E][1-4])/i;
    const match = prompt.match(moveRegex);
    if (match) {
      return {
        action: 'move',
        employee: match[1].trim(),
        from: match[2].toUpperCase(),
        to: match[3].toUpperCase()
      };
    }
  }

  // 3. Assign X to Z / Move X to Z (without from)
  // "Assign Priya to seat C3" / "Move Rahul to B4"
  if (query.includes('assign') || query.includes('place') || query.includes('put')) {
    const assignRegex = /(?:assign|place|put)\s+([\w\s]+?)\s+to\s+(?:seat\s+)?([a-eA-E][1-4])/i;
    const match = prompt.match(assignRegex);
    if (match) {
      return {
        action: 'assign',
        employee: match[1].trim(),
        to: match[2].toUpperCase()
      };
    }
  }

  // 4. Remove X from his seat
  // "Remove Amit from his seat"
  if (query.includes('remove') || query.includes('unassign') || query.includes('free')) {
    const removeRegex = /(?:remove|unassign|free)\s+([\w\s]+?)(?:\s+from\s+.*|\s+seat.*|)$/i;
    const match = prompt.match(removeRegex);
    if (match) {
      return {
        action: 'remove',
        employee: match[1].trim()
      };
    }
  }

  // 5. Allocate the next available seat to X
  // "Allocate the next available seat to John"
  if (query.includes('next available') || query.includes('allocate next')) {
    const allocRegex = /(?:allocate|assign)\s+(?:the\s+)?next\s+available\s+(?:seat\s+)?to\s+([\w\s]+)/i;
    const match = prompt.match(allocRegex);
    if (match) {
      return {
        action: 'allocate_next',
        employee: match[1].trim()
      };
    }
  }

  // Fallback default
  return null;
};

/**
 * Sends prompt to Google Gemini API to parse into structured JSON.
 * Falls back to local regex parser if GEMINI_API_KEY is missing or request fails.
 */
export const parseAiCommand = async (prompt) => {
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    console.log('No GEMINI_API_KEY in environment. Using Local Regex parser...');
    const local = parseLocalCommand(prompt);
    if (local) return local;
    throw new Error('Local parser could not match command, and no Gemini API Key was configured.');
  }

  try {
    const systemInstruction = `You are a database query parser for an office seating application.
Translate the user's prompt into a JSON object matching this schema:
{
  "action": "move" | "assign" | "swap" | "remove" | "allocate_next" | "unknown",
  "employee": string | null,
  "employee2": string | null, // for swap
  "from": string | null, // standard seat name like "A2"
  "to": string | null, // standard seat name like "B4"
  "explanation": string // short sentence describing what you did
}

Rules:
- Row letters are A, B, C, D, E and columns are 1, 2, 3, 4. Invalid seat numbers should set action to "unknown".
- Map user commands to these actions:
  - "move" (moving employee from seat to seat, requires employee, from, to)
  - "assign" (putting employee on a specific seat, requires employee, to)
  - "swap" (swapping seats of employee and employee2, requires employee, employee2)
  - "remove" (unassigning employee from their current seat, requires employee)
  - "allocate_next" (find first vacant seat and assign, requires employee)
- Return JSON only. No markdown formatting.`;

    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`;
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        contents: [{
          parts: [{ text: `${systemInstruction}\n\nUser Prompt: "${prompt}"` }]
        }],
        generationConfig: {
          responseMimeType: "application/json"
        }
      })
    });

    if (!response.ok) {
      throw new Error(`Gemini API HTTP ${response.status}`);
    }

    const data = await response.json();
    const resultText = data.candidates?.[0]?.content?.parts?.[0]?.text;
    
    return JSON.parse(resultText.trim());
  } catch (err) {
    console.error('Gemini parsing failed, trying local regex parser:', err.message);
    const local = parseLocalCommand(prompt);
    if (local) {
      local.explanation = `⚠️ Local Regex Match: ${local.action} action parsed.`;
      return local;
    }
    throw new Error(`AI parse error: ${err.message}`);
  }
};
