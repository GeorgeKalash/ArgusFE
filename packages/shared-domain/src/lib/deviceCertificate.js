import axios from 'axios'

// The browser sends the certificate of a registered computer only with requests that carry credentials.
// Only secure-api asks for it. The other API addresses answer with "Access-Control-Allow-Origin: *", which browsers refuse for such requests.
axios.interceptors.request.use(config => {
  if (config.url?.startsWith('https://secure-api.')) config.withCredentials = true

  return config
})
