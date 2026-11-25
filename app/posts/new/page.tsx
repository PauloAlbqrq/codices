"use client";

import CreatePostForm from "@/components/CreatePostForm/CreatePostForm";
import HomeHeader from "@/components/HomeHeader/HomeHeader";

export default function NewPostPage() {
    return (
        <div className="flex flex-col grow">
            <HomeHeader />
            <div className="flex grow flex-col justify-center p-4 pt-16">
                <CreatePostForm />
            </div>
        </div>
    );
}
