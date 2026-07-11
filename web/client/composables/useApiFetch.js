// composables/useApiFetch.js
import Config from '../app-config.js'
export function useApiFetch() {
  // const config = useRuntimeConfig()
  const token = useCookie('UToken').value
  const apiBase = Config.apiBase

  const toUrlEncoded = (obj) =>
    Object.keys(obj)
      .map((key) => `${encodeURIComponent(key)}=${encodeURIComponent(obj[key])}`)
      .join('&')

  const request = async (method, url, data = {}, headers = {}) => {
    try {
      const res = await useFetch(apiBase + url, {
        method,
        query: method === 'GET' ? data : undefined,
        body: method === 'POST' ?
          toUrlEncoded(data) :
          undefined,
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          ...(token ? {
            Usertoken: token
          } : {}),
          ...headers,
        }
      })
      try {
        const parsed = JSON.parse(res.data.value)
        if (parsed && parsed.code == 401) {
          // navigateTo('/login')
        }
        return parsed
      } catch (e) {
        return res.data.value
      }
    } catch (e) {
      return null
    }
  }


  return {
    get: (url, data = {}, headers = {}) => request('GET', url, data, headers),
    post: (url, data = {}, headers = {}) => request('POST', url, data, headers),
  }
}