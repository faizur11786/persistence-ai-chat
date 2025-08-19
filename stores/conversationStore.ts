import { create } from "zustand";

export type Message = {
  text: string;
  files?: FileList;
  isWelcome?: boolean;
  conversationId?: string;
};

interface ConversationState {
  message: Message | undefined;
  setMessage: (message: Message) => void;
  clearMessage: () => void;
}

export const useConversationStore = create<ConversationState>((set) => ({
  message: undefined,
  setMessage: (message) => set({ message }),
  clearMessage: () => set({ message: undefined }),
}));
