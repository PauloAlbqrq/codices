import { useEffect, useRef, useState } from "react";
import Link from "next/link";

import { api } from "@/lib/apiFetch";
import { getApiErrorMessage } from "@/lib/apiErrors";
import { formatRelativeTime } from "@/lib/date";
import { cn } from "@/lib/utils";
import { useProfileTheme } from "@/lib/useProfileTheme";
import { Button } from "../ui/button";
import { Card } from "../ui/card";
import IconWrapper from "../IconWrapper/IconWrapper";
import { FieldError } from "../ui/field";
import usePostDisplayStore from "@/storage/postDisplayStore";
import useUiStore from "@/storage/uiStore";
import useUserStore from "@/storage/userStore";
import CommentSection from "../CommentSection/CommentSection";
import type { ReactionType } from "@/db/schema";
import type { ProfileStyles } from "@/types/Profile";
import type IconType from "@/types/IconType";

const PLACEHOLDER_AVATAR = "https://picsum.photos/id/237/200/300";

const REACTIONS: Array<{ type: ReactionType; emoji: string; title: string }> = [
    { type: "love", emoji: "❤️", title: "Amor" },
    { type: "support", emoji: "🫂", title: "Apoio" },
    { type: "celebrate", emoji: "🎉", title: "Celebração" },
    { type: "pondering", emoji: "🤔", title: "Pensativo" },
    { type: "interesting", emoji: "🧐", title: "Interessante" },
    { type: "disagree", emoji: "👎", title: "Discordo" },
    { type: "sad", emoji: "😢", title: "Triste" },
];

const POSITIVE_REACTIONS = new Set<ReactionType>(["love", "support", "celebrate"]);
const NEUTRAL_REACTIONS = new Set<ReactionType>(["interesting", "pondering"]);

type Summary = {
    positive: number;
    neutral: number;
    negative: number;
    total: number;
};

function reactionCategory(reaction: ReactionType): keyof Summary {
    if (POSITIVE_REACTIONS.has(reaction)) {
        return "positive";
    }
    if (NEUTRAL_REACTIONS.has(reaction)) {
        return "neutral";
    }
    return "negative";
}

// Calcula o summary local após trocar a reação do usuário (sem expor números).
function applyReactionChange(
    summary: Summary,
    oldReaction: string | null,
    nextReaction: string | null,
): Summary {
    const next = { ...summary };

    const bump = (reaction: string, delta: number) => {
        const category = reactionCategory(reaction as ReactionType);
        next[category] += delta;
    };

    if (oldReaction) {
        bump(oldReaction, -1);
        next.total -= 1;
    }

    if (nextReaction) {
        bump(nextReaction, 1);
        next.total += 1;
    }

    return next;
}

function ReactionBar({ summary }: { summary?: Summary }) {
    if (!summary || summary.total <= 0) {
        return null;
    }

    const decisive = summary.positive + summary.negative;
    if (decisive <= 0) {
        return null;
    }

    // Largura da linha = % de reações positivas/negativas em relação ao total
    // (proporcional ao card). Verde = positivas, vermelho = negativas.
    const widthPercent = Math.min(100, (decisive / summary.total) * 100);
    const positivePercent = (summary.positive / decisive) * 100;

    return (
        <div className="h-1 w-full overflow-hidden" aria-hidden="true">
            <div className="flex h-full" style={{ width: `${widthPercent}%`, opacity: 0.5 }}>
                <div className="h-full bg-green-600" style={{ width: `${positivePercent}%` }} />
                <div className="h-full bg-red-600" style={{ width: `${100 - positivePercent}%` }} />
            </div>
        </div>
    );
}

export default function PostsFeed() {
    const { currentPostCount, setCurrentPostCount, posts, setPosts } = usePostDisplayStore();
    const profile = useUserStore((state) => state.profile);
    const [isReacting, setIsReacting] = useState(false);
    const [reactionError, setReactionError] = useState<string | null>(null);
    const [isDeletingPost, setIsDeletingPost] = useState(false);
    const [deleteError, setDeleteError] = useState<string | null>(null);
    const theme = useProfileTheme();
    const stylesCacheRef = useRef<Map<string, ProfileStyles>>(new Map());

    const post = posts[currentPostCount];
    const authorDisplayName = post?.author.displayName;
    const authorHandle = post?.author.handle;
    const postCreationTime = post?.createdAt;
    const isOwnPost = Boolean(profile?.handle && post && profile.handle === post.author.handle);

    // A interface segue o estilo do perfil do autor do post atual.
    useEffect(() => {
        const handle = post?.author.handle;
        const { setProfileStyles, setIconTheme } = useUiStore.getState();

        if (!handle) {
            setProfileStyles(null);
            setIconTheme("haiku");
            return;
        }

        const applyStyles = (styles: ProfileStyles) => {
            setProfileStyles(styles);
            setIconTheme(styles.iconStyle as IconType);
        };

        const cached = stylesCacheRef.current.get(handle);
        if (cached) {
            applyStyles(cached);
            return;
        }

        const controller = new AbortController();
        api
            .get<{ styles: ProfileStyles }>(`/profiles/${handle}`, {
                signal: controller.signal,
            })
            .then(({ data }) => {
                stylesCacheRef.current.set(handle, data.styles);
                applyStyles(data.styles);
            })
            .catch(() => {
                // rede/404: mantém o estilo atual
            });

        return () => controller.abort();
    }, [post?.author.handle]);

    async function toggleReaction(reaction: ReactionType) {
        if (!post || isReacting) {
            return;
        }
        setIsReacting(true);
        setReactionError(null);

        const oldReaction = post.myReaction;
        const nextReaction = oldReaction === reaction ? null : reaction;

        const previousPosts = usePostDisplayStore.getState().posts;
        setPosts(
            previousPosts.map((item) =>
                item.id === post.id
                    ? {
                          ...item,
                          myReaction: nextReaction,
                          summary: applyReactionChange(item.summary, oldReaction, nextReaction),
                      }
                    : item,
            ),
        );

        try {
            if (nextReaction) {
                await api.put(`/posts/${post.id}/reaction`, { reaction: nextReaction });
            } else {
                await api.delete(`/posts/${post.id}/reaction`);
            }
        } catch (error) {
            setPosts(previousPosts); // reverte o estado otimista
            setReactionError(getApiErrorMessage(error));
        } finally {
            setIsReacting(false);
        }
    }

    async function deletePost() {
        if (!post || isDeletingPost) {
            return;
        }

        if (!window.confirm("Excluir este post?")) {
            return;
        }

        setIsDeletingPost(true);
        setDeleteError(null);

        try {
            await api.delete(`/posts/${post.id}`);

            const current = usePostDisplayStore.getState();
            const nextPosts = current.posts.filter((item) => item.id !== post.id);
            setPosts(nextPosts);
            setCurrentPostCount(Math.max(0, Math.min(currentPostCount, nextPosts.length - 1)));
        } catch (error) {
            setDeleteError(getApiErrorMessage(error));
        } finally {
            setIsDeletingPost(false);
        }
    }

    return (
        <>
            <div className="flex w-full justify-center items-center">
                <Button size="icon-lg" onClick={() => { if (currentPostCount > 0) setCurrentPostCount(currentPostCount - 1) }} ><IconWrapper icon={"left_arrow"} /></Button>
                <div className="max-w-200 w-full m-4">
                    <div className="flex items-center mb-4">
                        <Link href={`/${authorHandle}/`}>
                            <img className="h-14 w-14 bg-green-500 rounded-full object-cover" alt="Avatar do autor" src={post?.author.avatarUrl || PLACEHOLDER_AVATAR} />
                        </Link>
                        <div className="items-center ml-2">
                            <b><Link href={`/${authorHandle}/`}>{authorDisplayName}</Link></b>
                            <div><Link href={`/${authorHandle}/`}>@{authorHandle}</Link> - {formatRelativeTime(postCreationTime)}</div>
                        </div>
                        {isOwnPost && (
                            <Button
                                size="sm"
                                variant="destructive"
                                className="ml-auto"
                                disabled={isDeletingPost}
                                onClick={() => void deletePost()}
                            >
                                {isDeletingPost ? "Excluindo..." : "Excluir"}
                            </Button>
                        )}
                    </div>
                    <Card post className="h-120 max-w-200 overflow-y-scroll px-4">
                        <p className="wrap-anywhere text-justify text-xl">
                            {post?.content || "Nenhum post para exibir"}
                        </p>
                    </Card>
                    <ReactionBar summary={post?.summary} />
                </div>
                <Button size="icon-lg" onClick={() => { if (currentPostCount < posts.length - 1) setCurrentPostCount(currentPostCount + 1) }}><IconWrapper icon={"right_arrow"} /></Button>
            </div>
            <div className="flex flex-col items-center gap-1">
                <div className="flex justify-around items-center w-120 mx-auto mt-4">
                    {REACTIONS.map(({ type, emoji, title }) => {
                        const isActive = post?.myReaction === type;
                        return (
                            <Button
                                key={type}
                                size="icon"
                                variant="ghost"
                                title={title}
                                disabled={isReacting}
                                onClick={() => void toggleReaction(type)}
                                className={cn(isActive && "ring-1 ring-black/20")}
                                style={isActive ? { backgroundColor: theme.accentColor } : undefined}
                            >
                                {emoji}
                            </Button>
                        );
                    })}
                    <CommentSection />
                </div>
                {reactionError && <FieldError>{reactionError}</FieldError>}
                {deleteError && <FieldError>{deleteError}</FieldError>}
            </div>
        </>
    );
}
