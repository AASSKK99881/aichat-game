import axios from 'axios';

const API_BASE_URL = 'http://localhost:8080';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

export interface ChatRoom {
  id: number;
  name?: string;
  createdAt?: string;
}

export const chatApi = {
  sendMessage: async (roomId: number, userPrompt: string): Promise<string> => {
    const response = await api.post(`/${roomId}/chat`, null, {
      params: {
        userPrompt,
      },
    });
    return response.data;
  },

  getRoomList: async (): Promise<ChatRoom[]> => {
    const response = await api.get('/rooms');
    return response.data;
  },
};
