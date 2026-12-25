import api from './api'

const eventService = {

    async list(params = {}) {
        const response = await api.get('/events', { params })

        return response.data.data
    },

    async stats() {
        const response = await api.get('/events/stats')

        return response.data.data
    },

    async publish(payload) {
        const response = await api.post('/events', payload)

        return response.data.data
    },

}

export default eventService
