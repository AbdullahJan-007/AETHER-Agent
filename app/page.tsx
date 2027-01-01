"use client";

import React, { useState, useEffect, useCallback } from "react";
import { FolderCode, FileDiff, Eye, X } from "lucide-react";
import { Sidebar, WorkstationHeader, type RightPanelTab } from "@/components/layout";
import {
  ProjectSwitcher,
  FileTree,
  StagedDiffViewer,
  ReviewDialog,
  LivePreview,
} from "@/components/workspace";
import { TerminalDrawer } from "@/components/terminal";
import { MessageList, ChatInput } from "@/components/chat";
import { IconButton } from "@/components/ui/icon-button";
import { useWorkstationStore, workstationStore } from "@/store/workstation-store";
import { useConversations } from "@/hooks/use-conversations";
import { useChatSession } from "@/hooks/use-chat-session";
import type { AgentMode } from "@/lib/agent/system-prompt";
import type { ProposedChange } from "@/lib/agent/tools/types";
import { toast } from "sonner";

export default function WorkstationPage() {
  const {
    projectRoot,
    workspaceMode,
    virtualFiles,
    userApiKey,
    selectedModel,
    selectedFile,
    selectedFileContent,
    addStagedDiff,
    clearStagedDiffs,
    setFileTree,
    setSelectedFile,
  } = useWorkstationStore();

  const [activeMode, setActiveMode] = useState<AgentMode>("build");
  const [rightTab, setRightTab] = useState<RightPanelTab>("files");
  const [isReviewOpen, setIsReviewOpen] = useState(false);
  const [activeProposals, setActiveProposals] = useState<ProposedChange[]>([]);
  const [isLeftSidebarOpen, setIsLeftSidebarOpen] = useState(false);
  const [isRightPanelOpen, setIsRightPanelOpen] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined" && window.innerWidth >= 1024) {
      setIsLeftSidebarOpen(true);
      setIsRightPanelOpen(true);
    }
  }, []);

  const {
    conversations,
    activeId,
    activeConversation,
    setActiveConversation,
    selectConversation,
    newChat,
    saveConversation,
    renameConversation,
    deleteConversation,
    exportConversations,
    importConversations,
  } = useConversations();

  const { isStreaming, proposedChanges, setProposedChanges, sendMessage, stop } =
    useChatSession();

  useEffect(() => {
    if (!activeId && conversations.length > 0) {
      selectConversation(conversations[0].id);
    } else if (!activeId && conversations.length === 0) {
      newChat(projectRoot || ".", "build");
    }
  }, [activeId, conversations, selectConversation, newChat, projectRoot]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "b") {
        e.preventDefault();
        setIsLeftSidebarOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  useEffect(() => {
    if (proposedChanges.length > 0) {
      setActiveProposals(proposedChanges);
      for (const p of proposedChanges) addStagedDiff(p.diff);
    }
  }, [proposedChanges, addStagedDiff]);

  const refreshWorkspaceTree = useCallback(
    async (savedPaths: string[] = []) => {
      if (workspaceMode === "browser") {
        if (selectedFile && savedPaths.includes(selectedFile)) {
          const latest = workstationStore.getState().virtualFiles[selectedFile];
          if (latest !== undefined) setSelectedFile(selectedFile, latest);
        }
        return;
      }

      const targetRoot = projectRoot || ".";
      try {
        const res = await fetch(
          `/api/workspace?action=tree&root=${encodeURIComponent(targetRoot)}`
        );
        const data = await res.json();
        if (data.success && Array.isArray(data.tree)) setFileTree(data.tree);

        if (selectedFile && savedPaths.includes(selectedFile)) {
          const readRes = await fetch(
            `/api/workspace?action=read&file=${encodeURIComponent(
              selectedFile
            )}&root=${encodeURIComponent(targetRoot)}`
          );
          const readData = await readRes.json();
          if (readData.success) setSelectedFile(selectedFile, readData.content);
        }
      } catch {
        // Ignore background refresh error
      }
    },
    [workspaceMode, projectRoot, selectedFile, setFileTree, setSelectedFile]
  );

  const currentMessages = activeConversation?.messages || [];
  const latestAssistantContent =
    [...currentMessages].reverse().find((m) => m.role === "assistant")?.content || "";

  const handleSendMessage = (
    text: string,
    mode: AgentMode,
    attachments: Array<{ name: string; content: string }>
  ) => {
    const root = projectRoot || ".";

    sendMessage({
      content: text,
      root,
      mode,
      existingMessages: currentMessages,
      attachedFiles: attachments.map((a) => ({ path: a.name, content: a.content })),
      virtualFiles: workspaceMode === "browser" ? virtualFiles : undefined,
      apiKey: userApiKey || undefined,
      model: selectedModel || undefined,
      onUpdate: (updatedMessages) => {
        if (activeConversation) {
          setActiveConversation({
            ...activeConversation,
            projectRoot: root,
            messages: updatedMessages,
            updatedAt: new Date().toISOString(),
          });
        }
      },
      onFinished: (finishedMessages, proposals) => {
        if (activeConversation) {
          const updated = {
            ...activeConversation,
            projectRoot: root,
            messages: finishedMessages,
            updatedAt: new Date().toISOString(),
          };
          setActiveConversation(updated);
          saveConversation(updated);
        }

        if (proposals.length > 0) {
          setActiveProposals(proposals);
          setIsReviewOpen(true);
        }
      },
    });
  };

  const handleOpenReview = (changes?: ProposedChange[]) => {
    if (changes && changes.length > 0) setActiveProposals(changes);
    setIsReviewOpen(true);
  };

  const handleSaved = (savedPaths: string[]) => {
    setProposedChanges([]);
    setActiveProposals([]);
    clearStagedDiffs();
    refreshWorkspaceTree(savedPaths);
  };

  const closeMobileOverlays = () => {
    if (typeof window !== "undefined" && window.innerWidth < 1024) {
      setIsLeftSidebarOpen(false);
      setIsRightPanelOpen(false);
    }
  };

  return (
    <div className="relative flex h-[100dvh] w-full overflow-hidden bg-[var(--bg-canvas)] text-[var(--ink-primary)] font-sans">
      {/* Mobile / Tablet Scrim */}
      {(isLeftSidebarOpen || isRightPanelOpen) && (
        <div
          onClick={closeMobileOverlays}
          aria-hidden="true"
          className="fixed inset-0 z-30 bg-black/55 backdrop-blur-xs lg:hidden"
        />
      )}

      {/* Left Sidebar Drawer */}
      {isLeftSidebarOpen && (
        <div className="fixed inset-y-0 left-0 z-40 lg:static lg:z-auto h-full">
          <Sidebar
            conversations={conversations}
            activeId={activeId}
            onSelectConversation={selectConversation}
            onNewChat={() => newChat(projectRoot || ".", activeMode)}
            onRenameConversation={renameConversation}
            onDeleteConversation={deleteConversation}
            onExportChats={exportConversations}
            onImportChats={importConversations}
            onCloseMobile={() => setIsLeftSidebarOpen(false)}
            currentProject={projectRoot}
          />
        </div>
      )}

      {/* Main Column */}
      <div className="flex flex-col flex-1 min-w-0 h-full overflow-hidden">
        <WorkstationHeader
          activeRightTab={rightTab}
          onTabChange={setRightTab}
          title={activeConversation?.title}
          onOpenReview={() => handleOpenReview(activeProposals)}
          pendingChangesCount={activeProposals.length}
          isLeftSidebarOpen={isLeftSidebarOpen}
          onToggleLeftSidebar={() => {
            setIsLeftSidebarOpen((prev) => {
              const next = !prev;
              if (next && typeof window !== "undefined" && window.innerWidth < 1024) {
                setIsRightPanelOpen(false);
              }
              return next;
            });
          }}
          isRightPanelOpen={isRightPanelOpen}
          onToggleRightPanel={() => {
            setIsRightPanelOpen((prev) => {
              const next = !prev;
              if (next && typeof window !== "undefined" && window.innerWidth < 1024) {
                setIsLeftSidebarOpen(false);
              }
              return next;
            });
          }}
        />

        <div className="flex flex-1 min-h-0 overflow-hidden">
          <main className="studio-canvas flex flex-col flex-1 min-w-0 min-h-0 lg:border-r border-[var(--border-subtle)]">
            <ProjectSwitcher />

            <MessageList
              messages={currentMessages}
              isStreaming={isStreaming}
              onOpenReview={handleOpenReview}
              onQuickPrompt={(prompt) => handleSendMessage(prompt, activeMode, [])}
            />

            <ChatInput
              onSendMessage={handleSendMessage}
              onStopGeneration={stop}
              isGenerating={isStreaming}
              activeMode={activeMode}
              onModeChange={setActiveMode}
            />

            {workspaceMode === "disk" && (
              <TerminalDrawer
                onFixWithAI={(errLog) => handleSendMessage(errLog, "debug", [])}
              />
            )}
          </main>

          {/* Right Workspace & Preview Panel */}
          {isRightPanelOpen && (
            <aside className="fixed inset-y-0 right-0 z-40 lg:static lg:z-auto flex flex-col w-[92vw] max-w-[400px] lg:w-96 xl:w-[420px] shrink-0 bg-[var(--bg-rail)] border-l border-[var(--border-subtle)] shadow-2xl lg:shadow-none h-full">
              {/* Mobile/Tablet Drawer Header */}
              <div className="flex lg:hidden items-center justify-between px-3 h-12 border-b border-[var(--border-subtle)] bg-[var(--bg-rail)] shrink-0">
                <div className="flex items-center gap-0.5 bg-[var(--surface-subtle)] p-0.5 rounded-lg border border-[var(--border-subtle)]">
                  {(
                    [
                      { id: "files", label: "Files", icon: FolderCode },
                      { id: "diff", label: "Diffs", icon: FileDiff },
                      { id: "preview", label: "Preview", icon: Eye },
                    ] as const
                  ).map((t) => {
                    const Icon = t.icon;
                    const active = rightTab === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setRightTab(t.id)}
                        className={`px-2.5 py-1 text-xs rounded-md font-medium flex items-center gap-1 border ${
                          active
                            ? "bg-[var(--surface-elevated)] text-[var(--ink-primary)] border-[var(--border-strong)]"
                            : "text-[var(--ink-secondary)] border-transparent"
                        }`}
                      >
                        <Icon
                          className={`w-3.5 h-3.5 ${active ? "text-[var(--accent-teal)]" : ""}`}
                          aria-hidden="true"
                        />
                        <span>{t.label}</span>
                      </button>
                    );
                  })}
                </div>

                <IconButton
                  size="sm"
                  label="Close workspace panel"
                  onClick={() => setIsRightPanelOpen(false)}
                  icon={<X className="w-4 h-4" aria-hidden="true" />}
                />
              </div>

              <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
                {rightTab === "files" && (
                  <div className="flex flex-col h-full">
                    <FileTree />
                    {selectedFile && selectedFileContent !== null && (
                      <div className="border-t border-[var(--code-border)] bg-[var(--code-bg)] text-[var(--code-ink)] shrink-0 flex flex-col max-h-60">
                        <div className="px-3 h-8 bg-[var(--code-header)] border-b border-[var(--code-border)] flex items-center justify-between gap-2 shrink-0">
                          <span className="font-mono text-[11px] text-[var(--code-ink)] truncate">
                            {selectedFile}
                          </span>
                          <button
                            type="button"
                            onClick={() => setSelectedFile(null, null)}
                            aria-label="Close file preview"
                            title="Close file preview"
                            className="p-1 rounded text-[var(--code-muted)] hover:text-white hover:bg-white/10"
                          >
                            <X className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>
                        <pre className="p-3 overflow-auto font-mono text-xs leading-5 tabular-nums whitespace-pre">
                          {selectedFileContent}
                        </pre>
                      </div>
                    )}
                  </div>
                )}

                {rightTab === "diff" && <StagedDiffViewer />}

                {rightTab === "preview" && (
                  <LivePreview latestAssistantContent={latestAssistantContent} />
                )}
              </div>
            </aside>
          )}
        </div>
      </div>

      <ReviewDialog
        isOpen={isReviewOpen}
        onClose={() => setIsReviewOpen(false)}
        changes={activeProposals}
        projectRoot={projectRoot || "."}
        onSaved={handleSaved}
        onDiscard={() => {
          setActiveProposals([]);
          setProposedChanges([]);
          clearStagedDiffs();
          setIsReviewOpen(false);
          toast.info("Proposed changes discarded.");
        }}
        onAskRevision={(feedback) => {
          handleSendMessage(feedback, "build", []);
        }}
      />
    </div>
  );
}
