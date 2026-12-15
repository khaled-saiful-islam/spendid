/** Tapping Ask while already on Ask asks the page to go back to a new chat (its home). */
export const NEW_CHAT_EVENT = "spendid:new-chat";

export function requestNewChat(): void {
	window.dispatchEvent(new Event(NEW_CHAT_EVENT));
}
