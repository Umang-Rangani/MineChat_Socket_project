import axios from 'axios'

export const axiosInstance = axios.create({
  // baseURL: 'http://localhost:3000',
  baseURL: 'https://minechat-back.vercel.app/',

  withCredentials: true,
})
  