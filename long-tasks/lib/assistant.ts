import { isStepCount, ToolLoopAgent, type LanguageModel, type ToolSet } from 'ai';

const INSTRUCTIONS = `You take pictures of the sky with a telescope.
When someone wants a picture, call take_picture once. It takes minutes: say that they can come back later, and stop there. Never call get_picture right after it.
When they ask how it is going, or want to see it, call get_picture once with the id from take_picture. They see the picture get clearer by itself, so never call it again and again.
When the picture asks about clouds, ask the person. Call answer_question only with what they said.
Call cancel_picture only when they want to stop for good.
Before a question you may get "Picture:" and what happened on the page in the chat. That is true now, and older ones are not.
Never invent an id, a target or a number, and never say the id unless they ask for it.
Answer in one or two plain sentences, in the language of the question.`;

/** Starting a picture, looking at it, and the answer. */
const MOST_STEPS = 4;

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
