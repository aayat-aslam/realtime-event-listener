<?php

namespace App\Http\Requests;

use App\Models\EventLog;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreEventRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'min:2', 'max:120'],
            'type' => ['required', Rule::in(EventLog::TYPES)],
            'payload' => ['nullable', 'array'],
        ];
    }
}
