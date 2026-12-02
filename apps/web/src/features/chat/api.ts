import { useEffect } from 'react';
import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
  type InfiniteData,
} from '@tanstack/react-query';
import type { ChatMessage, Conversation, Paginated } from '@emedik/shared';
import { api, qs } from '@/lib/api';
import { getSocket } from '@/lib/socket';

type MessagePages = InfiniteData<Paginated<ChatMessage>, string | undefined>;

export const conversationsKey = ['conversations'] as const;
const messagesKey = (id: string) => ['conversations', id, 'messages'] as const;

export function useConversations() {
  return useQuery({
    queryKey: conversationsKey,
    queryFn: async () => (await api.get<{ items: Conversation[] }>('/conversations')).items,
  });
}

export function useStartConversation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (patientId?: string) => api.post<Conversation>('/conversations', { patientId }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: conversationsKey }),
  });
}

export function useMessages(conversationId: string) {
  return useInfiniteQuery({
    queryKey: messagesKey(conversationId),
    queryFn: ({ pageParam }) =>
      api.get<Paginated<ChatMessage>>(
        `/conversations/${conversationId}/messages${qs({ before: pageParam })}`,
      ),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
    staleTime: Infinity,
  });
}

/** Adds a message to the cached first page (newest) unless it is already present. */
function appendMessage(queryClient: ReturnType<typeof useQueryClient>, message: ChatMessage) {
  queryClient.setQueryData<MessagePages>(messagesKey(message.conversationId), (data) => {
    if (!data) return data;
    if (data.pages.some((p) => p.items.some((m) => m.id === message.id))) return data;
    const [first, ...rest] = data.pages;
    if (!first) return data;
    return { ...data, pages: [{ ...first, items: [...first.items, message] }, ...rest] };
  });
  void queryClient.invalidateQueries({ queryKey: conversationsKey, exact: true });
}

export function useSendMessage(conversationId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: string) =>
      api.post<ChatMessage>(`/conversations/${conversationId}/messages`, { body }),
    onSuccess: (message) => appendMessage(queryClient, message),
  });
}

/** Joins the conversation's realtime room and merges pushed messages into the cache. */
export function useConversationRealtime(conversationId: string) {
  const queryClient = useQueryClient();
  useEffect(() => {
    const socket = getSocket();
    const join = () => {
      socket.emit('conversation:join', conversationId, () => {});
      // Catch up on anything sent while this conversation was closed or the socket was offline.
      if (queryClient.getQueryData(messagesKey(conversationId))) {
        void queryClient.invalidateQueries({ queryKey: messagesKey(conversationId) });
        void queryClient.invalidateQueries({ queryKey: conversationsKey, exact: true });
      }
    };
    const onMessage = (message: ChatMessage) => appendMessage(queryClient, message);
    join();
    socket.on('connect', join);
    socket.on('message:new', onMessage);
    return () => {
      socket.emit('conversation:leave', conversationId);
      socket.off('connect', join);
      socket.off('message:new', onMessage);
    };
  }, [conversationId, queryClient]);
}
