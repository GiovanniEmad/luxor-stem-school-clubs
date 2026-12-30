export default {
  poweredByHeader: false,
  serverExternalPackages: ["pg"],
  experimental: {cpus: 2},
  async headers(){
    return [{source:"/:path*", headers:[
      {key:"X-Content-Type-Options",value:"nosniff"},
      {key:"Referrer-Policy",value:"same-origin"},
      {key:"X-Frame-Options",value:"SAMEORIGIN"},
      {key:"Permissions-Policy",value:"camera=(), microphone=(), geolocation=()"}
    ]}]
  }
}
