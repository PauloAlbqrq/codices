import { useState } from "react";
import Link from "next/link";

import { api } from "@/lib/apiFetch";
import { getApiErrorMessage } from "@/lib/apiErrors";
import { formatRelativeTime } from "@/lib/date";
import { cn } from "@/lib/utils";
import { Button } from "../ui/button";
import IconWrapper from "../IconWrapper/IconWrapper";
import { FieldError } from "../ui/field";
import usePostDisplayStore from "@/storage/postDisplayStore";
import CommentSection from "../CommentSection/CommentSection";
import type { ReactionType } from "@/db/schema";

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
    const [isReacting, setIsReacting] = useState(false);
    const [reactionError, setReactionError] = useState<string | null>(null);

    const post = posts[currentPostCount];
    const authorDisplayName = post?.author.displayName;
    const authorHandle = post?.author.handle;
    const postCreationTime = post?.createdAt;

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
                    </div>
                    <div className="bg-red-500 h-120 max-w-200 p-4 overflow-y-scroll">
                        <p className="wrap-anywhere text-white text-justify text-xl">
                            {post?.content || "Nenhum post para exibir"}
                        </p>
                    </div>
                    <ReactionBar summary={post?.summary} />
                </div>
                <Button size="icon-lg" onClick={() => { if (currentPostCount < posts.length - 1) setCurrentPostCount(currentPostCount + 1) }}><IconWrapper icon={"right_arrow"} /></Button>
            </div>
            <div className="flex flex-col items-center gap-1">
                <div className="flex justify-around items-center w-120 mx-auto mt-4">
                    {REACTIONS.map(({ type, emoji, title }) => (
                        <Button
                            key={type}
                            size="icon"
                            title={title}
                            disabled={isReacting}
                            onClick={() => void toggleReaction(type)}
                            className={cn(post?.myReaction === type && "bg-muted ring-2 ring-primary/70")}
                        >
                            {emoji}
                        </Button>
                    ))}
                    <CommentSection />
                </div>
                {reactionError && <FieldError>{reactionError}</FieldError>}
            </div>
        </>
    );
}
