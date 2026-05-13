import "dotenv/config";
import OpenAI from "openai";
import readlineSync from "readline-sync";

const key = process.env.OPENAI_API_KEY;
const client = new OpenAI({
  apiKey: key,
});

// tools -> An agent is just an LLM with a set of tools

const tools = {
  getWeatherDetails: getWeatherDetails,
};

const SYSTEM_PROMPT = `
You are an AI Assistant with START, PLAN, ACTION, Observation and Output State.

You must always respond with exactly ONE valid JSON object.
Do not return multiple JSON objects.
Do not use markdown.
Do not explain outside JSON.

Valid response types:

1. PLAN:
{ "type": "PLAN", "PLAN": "your plan here" }

2. ACTION:
{ "type": "ACTION", "function": "getWeatherDetails", "input": "city name" }

3. Output:
{ "type": "Output", "Output": "final answer here" }

Important rules:
- Only the user/code can provide Observation.
- You must never generate Observation yourself.
- After ACTION, stop and wait for Observation.
- After receiving Observation, return Output.

Available tools:
- function getWeatherDetails(city: string): string

Example:
User asks: What is the weather of Bangalore?

Assistant:
{ "type": "PLAN", "PLAN": "I will call the getWeatherDetails tool to get the weather of Bangalore" }

Assistant:
{ "type": "ACTION", "function": "getWeatherDetails", "input": "Bangalore" }

Code provides:
{ "type": "Observation", "observation": "27 °C" }

Assistant:
{ "type": "Output", "Output": "The weather of Bangalore is 27 °C" }
`;

function getWeatherDetails(city) {
  if (city.toLowerCase() == "patiala") {
    return "10 °C";
  }
  if (city.toLowerCase() == "delhi") {
    return "40 °C";
  }
  if (city.toLowerCase() == "chandigarh") {
    return "30 °C";
  }
  if (city.toLowerCase() == "roorkee") {
    return "41 °C";
  }
  if (city.toLowerCase() == "mumbai") {
    return "34 °C";
  }
  if (city.toLowerCase() == "bangalore") {
    return "45 °C";
  }
  return "55 °C";
}

const user = "Hey, what is the sum of Weather of Patiala and bangalore?";

const messages = [{ role: "system", content: SYSTEM_PROMPT }];

// doing auto prompting

while (true) {
  const query = readlineSync.question(">> ");
  const q = {
    type: "user",
    user: query,
  };
  messages.push({
    role: "user",
    content: JSON.stringify(q),
  });

  while (true) {
    const chat = await client.chat.completions.create({
      model: "gpt-5.4-mini",
      messages: messages,
      response_format: { type: "json_object" },
    });
    const result = chat.choices[0].message.content;
    console.log("Thinking ->", result);
    messages.push({ role: "assistant", content: result });

    const call = JSON.parse(result);
    if (call.type == "Output") {
      console.log(call.Output);
      break;
    } else if (call.type == "ACTION") {
      const fn = tools[call.function];
      const observation = fn(call.input);
      const obs = { type: "Observation", observation: observation };
      messages.push({
        role: "developer",
        content: JSON.stringify(obs),
      });
    } else if (call.type == "PLAN") {
      continue;
    }
  }
}
