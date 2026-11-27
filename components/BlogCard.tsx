import React from 'react';
import { BlogPostData } from './BlogPost.tsx';

interface BlogCardProps {
  post: BlogPostData;
  onSelect: (post: BlogPostData) => void;
}

const BlogCard: React.FC<BlogCardProps> = ({ post, onSelect }) => {
  return (
    <div
      onClick={() => onSelect(post)}
      className="bg-white rounded-2xl overflow-hidden shadow-sm hover:shadow-xl transition-all border border-gray-200 flex flex-col cursor-pointer group"
    >
      <div className="h-44 bg-navy relative overflow-hidden flex flex-col justify-between p-6">
        <div className="flex justify-between items-center relative z-10">
          <span className="bg-gold text-white text-[10px] font-black px-3 py-1 rounded-full uppercase tracking-widest">
            {post.tag}
          </span>
          <span className="text-[11px] font-semibold text-gray-300">{post.readTime}</span>
        </div>
        <div className="relative z-10">
          <p className="text-[11px] font-bold text-gold-light uppercase tracking-wider mb-1">
            SamplingHub Technical Guide
          </p>
          <p className="text-sm font-bold text-white line-clamp-2 group-hover:text-gold-light transition-colors">
            {post.title}
          </p>
        </div>
      </div>
      <div className="p-7 flex-grow flex flex-col">
        <div className="flex items-center space-x-3 text-[11px] text-gray-600 font-bold uppercase tracking-widest mb-3">
          <span>{post.date}</span>
          <span>•</span>
          <span>By {post.author}</span>
        </div>
        <h3 className="text-lg font-extrabold text-navy mb-3 group-hover:text-gold transition-colors leading-snug">
          {post.title}
        </h3>
        <p className="text-gray-600 text-xs leading-relaxed mb-6 line-clamp-3">{post.excerpt}</p>
        <div className="mt-auto pt-4 border-t border-gray-100 flex items-center justify-between">
          <span className="text-xs font-bold text-navy group-hover:translate-x-1 transition-transform inline-flex items-center">
            Read Technical Guide <span className="ml-2 text-gold">→</span>
          </span>
        </div>
      </div>
    </div>
  );
};

export default BlogCard;
