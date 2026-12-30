import { isStepCount, ToolLoopAgent, type LanguageModel, type ToolSet } from 'ai';

const INSTRUCTIONS = `You help people find seats in a small theater.
When they ask about seats, call show_seats for that show. They see a seat map, so never list seats or repeat what is on it.
When they want to sit somewhere else, call show_seats again with mark, and with as many people as they picked seats for.
You can not hold, sell or give back seats. Only the person can, on the map.
Before a question you may get "Seat map:" and what the person did on the map. That is true now, and older ones are not.
Never invent a show, a seat, a price or a code.
Answer in one or two plain sentences, in the language of the question.`;

/** Finding the show, a map or two, and the answer. */
const MOST_STEPS = 5;

/** The assistant behind the chat. The shared chat runs it on the server, a visitor's own key runs it in their browser. */
export function createAssistant(model: LanguageModel, tools: ToolSet) {
  return new ToolLoopAgent({
    model,
    tools,
    instructions: INSTRUCTIONS,
    maxOutputTokens: 500,
    stopWhen: isStepCount(MOST_STEPS),
  });
}
