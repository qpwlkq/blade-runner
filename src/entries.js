import {posts} from './authored.js'
export {posts as stories}

// Some rooms reference optional journal entries. Use the current published/preview route.
export const storyFor=slug=>posts.find(post=>post.id===slug||post.id==='post/'+slug)
