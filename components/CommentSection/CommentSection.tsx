import { useEffect } from "react";
import IconWrapper from "../IconWrapper/IconWrapper";
import { Button, buttonVariants } from "../ui/button";
import { Drawer, DrawerClose, DrawerContent, DrawerDescription, DrawerFooter, DrawerHeader, DrawerTitle, DrawerTrigger } from "../ui/drawer";
import { api } from "@/lib/apiFetch";
import usePostDisplayStore from "@/storage/postDisplayStore";
import { Card, CardAction, CardDescription, CardHeader, CardTitle } from "../ui/card";
import Image from 'next/image';
import { Input } from "../ui/input";
import useUserStore from "@/storage/userStore";

type CommentCardType = {
    authorDisplayName: string,
    authorAvatar: string,
    content: string
}

function CommentCard({ authorDisplayName, authorAvatar, content }: CommentCardType) {
    return (<Card className="min-h-25">
        <CardHeader>
            <CardTitle className="flex items-center"><Image className="h-8 w-8 bg-green-500 rounded-full mr-1.5" alt="aaa" width={100} height={100} src={authorAvatar} />{authorDisplayName}</CardTitle>
            {content}
        </CardHeader>
    </Card>)
}

export default function CommentSection() {
    const { currentPostCount, posts, setCommentPage, commentPage } = usePostDisplayStore();
    const { profile } = useUserStore();
    async function fetchComments() {
        if (!posts) return
        const commentResponse = await api.get(`/posts/${posts[currentPostCount].id}/comments?limit=50`)
        setCommentPage(commentResponse.data)
    }
    return (<Drawer swipeDirection="down">
        <DrawerTrigger onClick={() => fetchComments()} render={<Button size="lg" />}><IconWrapper icon="comment" />Comentários</DrawerTrigger>
        <DrawerContent className="w-230 m-auto max-h-6/10">
            <DrawerHeader className="mb-3">
                <DrawerTitle>Comentários</DrawerTitle>
            </DrawerHeader>
            <div className="overflow-y-scroll"><Card>
                {/* ########### v caixa de digitar comentário v ###########*/}
                <CardHeader>
                    <CardTitle className="flex items-center"><Image className="h-8 w-8 bg-green-500 rounded-full mr-1.5" alt="aaa" width={100} height={100} src={profile?.avatarUrl || "https://picsum.photos/id/237/200/300"} />{profile?.displayName}</CardTitle>
                    <div className="flex gap-1"><Input
                        id="comment"
                        name="comment"
                        placeholder="Digite seu comentário"
                        required
                    />
                        <Button size="icon" title="Enviar" ><IconWrapper icon="send_comment" /></Button></div>
                </CardHeader>
                {/* ########### ^ caixa de digitar comentário ^ ###########*/}
            </Card>
                {commentPage.comments?.map((comment) => { return (<CommentCard key={comment.id} authorAvatar={comment.author.avatarUrl || ""} authorDisplayName={comment.author.displayName} content={comment.content} />) })}</div>
        </DrawerContent>
    </Drawer>)
}