import {
  useExternalMessageConverter,
  useExternalStoreRuntime,
} from '@assistant-ui/core/react';
import {RuntimeAdapter} from '@assistant-ui/core/react';
import {AuiProvider, useAui} from '@assistant-ui/store';
import {ThreadPrimitive} from '@assistant-ui/react';
import type {ThreadMessageLike} from '@assistant-ui/core';
import React, {Component, useState} from 'react';

// ---------------------------------------------------------------------------
// Runtime Provider — stays mounted always
// ---------------------------------------------------------------------------

function RuntimeProvider({
  activeThreadId,
  messages,
  onCreateThread,
  children,
}: {
  activeThreadId: string;
  messages: ThreadMessageLike[];
  onCreateThread: () => void;
  children: React.ReactNode;
}) {
  const convertedMessages = useExternalMessageConverter<ThreadMessageLike>({
    callback: m => m,
    messages,
    isRunning: false,
  });

  const threadListAdapter = {
    threadId: activeThreadId,
    onSwitchToNewThread: onCreateThread,
  };

  const runtime = useExternalStoreRuntime({
    messages: convertedMessages,
    onNew: async () => {},
    adapters: {threadList: threadListAdapter},
  });

  const aui = useAui({threads: RuntimeAdapter(runtime)});
  return <AuiProvider value={aui}>{children}</AuiProvider>;
}

// ---------------------------------------------------------------------------
// ErrorBoundary
// ---------------------------------------------------------------------------

class ErrorBoundary extends Component<
  React.PropsWithChildren,
  {error: Error | null}
> {
  state = {error: null as Error | null};
  static getDerivedStateFromError(error: Error) {
    return {error};
  }
  render() {
    if (this.state.error) {
      return (
        <div data-testid="error-boundary" style={{color: 'red'}}>
          <h2>Crashed!</h2>
          <pre>{this.state.error.message}</pre>
        </div>
      );
    }
    return this.props.children;
  }
}

// ---------------------------------------------------------------------------
// NewChatButton — must be inside AuiProvider to access aui.threads()
// ---------------------------------------------------------------------------

function NewChatButton() {
  const aui = useAui();
  return (
    <button
      data-testid="new-chat"
      onClick={() => aui.threads().switchToNewThread()}>
      New Chat
    </button>
  );
}

// ---------------------------------------------------------------------------
// ChatThread — bare minimum
// ---------------------------------------------------------------------------

const Msg: React.FC = () => <div>msg</div>;
const msgComponents = {UserMessage: Msg, AssistantMessage: Msg};

function ChatThread() {
  return (
    <ThreadPrimitive.Root>
      <ThreadPrimitive.ViewportProvider>
        <ThreadPrimitive.Messages components={msgComponents} />
      </ThreadPrimitive.ViewportProvider>
    </ThreadPrimitive.Root>
  );
}

// ---------------------------------------------------------------------------
// App
// ---------------------------------------------------------------------------

const INITIAL_MESSAGES: ThreadMessageLike[] = [
  {id: 'm1', role: 'user', content: 'Hello'},
];

export default function App() {
  const [chatOpen, setChatOpen] = useState(true);
  const [activeThreadId, setActiveThreadId] = useState('t0');
  const [messages, setMessages] = useState(INITIAL_MESSAGES);

  function handleCreateThread() {
    setActiveThreadId(crypto.randomUUID());
    setMessages([]);
  }

  return (
    <RuntimeProvider
      activeThreadId={activeThreadId}
      messages={messages}
      onCreateThread={handleCreateThread}>
      <ErrorBoundary>
        <button data-testid="toggle-chat" onClick={() => setChatOpen(o => !o)}>
          {chatOpen ? 'Close Chat' : 'Open Chat'}
        </button>
        <NewChatButton />
        {chatOpen ? <ChatThread /> : null}
      </ErrorBoundary>
    </RuntimeProvider>
  );
}