import { useState } from "react";
import IconWrapper from "../IconWrapper/IconWrapper";
import { Button } from "../ui/button";
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle, DrawerTrigger } from "../ui/drawer";
import { api } from "@/lib/apiFetch";
import { getApiErrorMessage } from "@/lib/apiErrors";
import { formatRelativeTime } from "@/lib/date";
import usePostDisplayStore from "@/storage/postDisplayStore";
import { Card, CardHeader, CardTitle } from "../ui/card";
import { Input } from "../ui/input";
import { FieldError } from "../ui/field";
import useUserStore from "@/storage/userStore";

const PLACEHOLDER_AVATAR = "https://picsum.photos/id/237/200/300";

type CommentCardType = {
    authorDisplayName: string,
    authorAvatar: string,
    content: string,
    createdAt: string,
    isOwn: boolean,
    isDeleting: boolean,
    onDelete: () => void,
}

function CommentCard({ authorDisplayName, authorAvatar, content, createdAt, isOwn, isDeleting, onDelete }: CommentCardType) {
    return (<Card className="min-h-25">
        <CardHeader>
            <CardTitle className="flex items-center justify-between gap-2">
                <span className="flex items-center"><img className="h-8 w-8 bg-green-500 rounded-full object-cover mr-1.5" alt="Avatar" src={authorAvatar || PLACEHOLDER_AVATAR} />{authorDisplayName}</span>
                {isOwn && (
                    <Button size="sm" variant="destructive" disabled={isDeleting} onClick={onDelete}>
                        {isDeleting ? "Excluindo..." : "Excluir"}
                    </Button>
                )}
            </CardTitle>
            <div>{content}</div>
            <span className="text-muted-foreground">{formatRelativeTime(createdAt)}</span>
        </CardHeader>
    </Card>)
}

export default function CommentSection() {
    const { currentPostCount, posts, setCommentPage, commentPage } = usePostDisplayStore();
    const { profile } = useUserStore();
    const [commentText, setCommentText] = useState("");
    const [isSending, setIsSending] = useState(false);
    const [sendError, setSendError] = useState<string | null>(null);
    const [loadError, setLoadError] = useState<string | null>(null);
    const [deletingCommentId, setDeletingCommentId] = useState<string | null>(null);
    const [deleteCommentError, setDeleteCommentError] = useState<string | null>(null);

    const post = posts[currentPostCount];

    async function fetchComments() {
        if (!post) return;
        setLoadError(null);
        try {
            const commentResponse = await api.get(`/posts/${post.id}/comments?limit=50`);
            setCommentPage(commentResponse.data);
        } catch (error) {
            setLoadError(getApiErrorMessage(error));
        }
    }

    async function handleSendComment(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (!post || isSending) {
            return;
        }

        const trimmedContent = commentText.trim();
        if (!trimmedContent) {
            return;
        }

        setIsSending(true);
        setSendError(null);

        try {
            await api.post(`/posts/${post.id}/comments`, { content: trimmedContent });
            setCommentText("");
            await fetchComments();
        } catch (error) {
            setSendError(getApiErrorMessage(error));
        } finally {
            setIsSending(false);
        }
    }

    async function handleDeleteComment(commentId: string) {
        if (deletingCommentId) {
            return;
        }

        if (!window.confirm("Excluir este comentário?")) {
            return;
        }

        setDeletingCommentId(commentId);
        setDeleteCommentError(null);

        try {
            await api.delete(`/comments/${commentId}`);
            await fetchComments();
        } catch (error) {
            setDeleteCommentError(getApiErrorMessage(error));
        } finally {
            setDeletingCommentId(null);
        }
    }

    return (<Drawer swipeDirection="down">
        <DrawerTrigger onClick={() => void fetchComments()} render={<Button size="lg" />}><IconWrapper icon="comment" />Comentários</DrawerTrigger>
        <DrawerContent className="w-230 m-auto max-h-6/10">
            <DrawerHeader className="mb-3">
                <DrawerTitle>Comentários</DrawerTitle>
            </DrawerHeader>
            <div className="overflow-y-scroll"><Card>
                {/* ########### v caixa de digitar comentário v ###########*/}
                <CardHeader>
                    <CardTitle className="flex items-center"><img className="h-8 w-8 bg-green-500 rounded-full object-cover mr-1.5" alt="Seu avatar" src={profile?.avatarUrl || PLACEHOLDER_AVATAR} />{profile?.displayName}</CardTitle>
                    <form className="flex gap-1" onSubmit={handleSendComment}>
                        <Input
                            id="comment"
                            name="comment"
                            placeholder="Digite seu comentário"
                            value={commentText}
                            onChange={(event) => setCommentText(event.target.value)}
                            disabled={isSending}
                            required
                        />
                        <Button size="icon" title="Enviar" type="submit" disabled={isSending}><IconWrapper icon="send_comment" /></Button>
                    </form>
                    {sendError && <FieldError>{sendError}</FieldError>}
                </CardHeader>
                {/* ########### ^ caixa de digitar comentário ^ ###########*/}
            </Card>
                {loadError && <FieldError className="p-2">{loadError}</FieldError>}
                {deleteCommentError && <FieldError className="p-2">{deleteCommentError}</FieldError>}
                {commentPage.comments?.map((comment) => {
                    const isOwn = Boolean(profile?.handle && comment.author.handle === profile.handle);
                    return (
                        <CommentCard
                            key={comment.id}
                            authorAvatar={comment.author.avatarUrl || ""}
                            authorDisplayName={comment.author.displayName}
                            content={comment.content}
                            createdAt={comment.createdAt}
                            isOwn={isOwn}
                            isDeleting={deletingCommentId === comment.id}
                            onDelete={() => void handleDeleteComment(comment.id)}
                        />
                    );
                })}</div>
        </DrawerContent>
    </Drawer>)
}
