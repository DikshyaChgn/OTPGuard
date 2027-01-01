<?php

namespace App\Http\Requests;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

class StoreApplicationRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
    'name' => ['required', 'string', 'max:255'],
    'environment' => ['sometimes', 'required', 'in:sandbox,production'],
    'status' => ['sometimes', 'required', 'in:active,inactive'],
    'description' => ['nullable', 'string', 'max:1000'],
];
    }
}
