<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Carbon;

class OtpLogController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        // Validate incoming filters
        $validated = $request->validate([
            'search' => ['nullable', 'string', 'max:100'],
            'application_id' => ['nullable', 'integer', 'min:1'],
            'environment' => ['nullable', 'in:sandbox,production'],
            'status' => [
                'nullable',
                'in:sent,verified,failed,expired,blocked,pending,unknown,simulated'
            ],
            'from_date' => ['nullable', 'date_format:Y-m-d'],
            'to_date' => [
                'nullable',
                'date_format:Y-m-d',
                ...($request->filled('from_date')
                    ? ['after_or_equal:from_date']
                    : [])
            ],
            'page' => ['nullable', 'integer', 'min:1'],
        ]);

        // Determine the current OTP status
        $statusCase = "
            CASE
                WHEN otp_challenges.consumed_at IS NOT NULL
                    THEN 'verified'
                WHEN otp_challenges.failed_attempts >= 5
                    THEN 'blocked'
                WHEN otp_challenges.delivery_status = 'failed'
                    THEN 'failed'
                WHEN otp_challenges.expires_at <= ?
                    THEN 'expired'
                ELSE otp_challenges.delivery_status
            END
        ";

        // Retrieve only the authenticated user's OTP records
        $baseQuery = DB::table('otp_challenges')
            ->join(
                'applications',
                'otp_challenges.application_id',
                '=',
                'applications.id'
            )
            ->where('applications.user_id', $request->user()->id)
            ->select(
                'otp_challenges.id as challenge_id',
                'otp_challenges.application_id',
                'otp_challenges.recipient',
                'applications.name as application_name',
                'otp_challenges.delivery_status',
                'otp_challenges.environment',
                'otp_challenges.failed_attempts',
                'otp_challenges.expires_at',
                'otp_challenges.consumed_at',
                'otp_challenges.created_at'
            )
            ->selectRaw("$statusCase AS status", [now()]);

        $query = DB::query()->fromSub($baseQuery, 'logs');

        // Summary statistics across the user's applications
        $counts = (clone $query)
            ->selectRaw('status, COUNT(*) AS total')
            ->groupBy('status')
            ->pluck('total', 'status');

        $summary = [
            'total_requests' => (int) $counts->sum(),
            'simulated' => (clone $query)
            ->where('environment', 'sandbox')
            ->where('delivery_status', 'simulated')
            ->count(),
           'sent' => (clone $query)
    ->where('delivery_status', 'sent')
    ->count(),
            'verified' => (int) ($counts['verified'] ?? 0),
            'failed' => (int) ($counts['failed'] ?? 0),
            'expired' => (int) ($counts['expired'] ?? 0),
            'blocked' => (int) ($counts['blocked'] ?? 0),
            'pending' => (int) ($counts['pending'] ?? 0),
            'unknown' => (int) ($counts['unknown'] ?? 0),
        ];

        $todayStart = Carbon::now('Asia/Kathmandu')
    ->startOfDay()
    ->setTimezone(config('app.timezone'));

$todayEnd = Carbon::now('Asia/Kathmandu')
    ->startOfDay()
    ->addDay()
    ->setTimezone(config('app.timezone'));

$todayQuery = (clone $query)
    ->where('environment', 'production')
    ->where('created_at', '>=', $todayStart)
    ->where('created_at', '<', $todayEnd);

$today = [
    'sent' => (clone $todayQuery)
        ->where('delivery_status', 'sent')
        ->count(),

    'failed' => (clone $todayQuery)
        ->where('delivery_status', 'failed')
        ->count(),
];

$weeklyActivity = [];

$nepalToday = $todayStart->copy()
    ->setTimezone('Asia/Kathmandu');

for ($i = 6; $i >= 0; $i--) {
    $day = $nepalToday->copy()->subDays($i);

    $start = $day->copy()
        ->startOfDay()
        ->setTimezone(config('app.timezone'));

    $end = $day->copy()
        ->startOfDay()
        ->addDay()
        ->setTimezone(config('app.timezone'));

    $weeklyActivity[] = [
        'date' => $day->format('Y-m-d'),
        'label' => $i === 0 ? 'Today' : $day->format('D d'),
        'sent' => (clone $query)
        ->where('environment', 'production')
        ->where('created_at', '>=', $start)
        ->where('created_at', '<', $end)
        ->where('delivery_status', 'sent')
        ->count(),
    ];
}

        // Search by phone number or challenge ID
        if (!empty($validated['search'])) {
            $search = trim($validated['search']);

            $query->where(function ($q) use ($search) {
                $q->where('recipient', 'like', "%{$search}%")
                    ->orWhere('challenge_id', 'like', "%{$search}%");
            });
        }

        // Filter by application
        if (!empty($validated['application_id'])) {
            $query->where(
                'application_id',
                $validated['application_id']
            );
        }

        // Filter by environment
        if (!empty($validated['environment'])) {
            $query->where('environment', $validated['environment']);
        }

        // Filter by OTP status
        if (!empty($validated['status'])) {
            $query->where('status', $validated['status']);
        }

        // Filter by starting date (Nepal time)
        if (!empty($validated['from_date'])) {
            $from = Carbon::parse(
                $validated['from_date'],
                'Asia/Kathmandu'
            )->startOfDay()->setTimezone(config('app.timezone'));

            $query->where('created_at', '>=', $from);
        }

        // Filter by ending date (Nepal time)
        if (!empty($validated['to_date'])) {
            $to = Carbon::parse(
                $validated['to_date'],
                'Asia/Kathmandu'
            )->startOfDay()->addDay()
                ->setTimezone(config('app.timezone'));

            $query->where('created_at', '<', $to);
        }

        // Pagination
        $logs = $query
            ->orderByDesc('created_at')
            ->orderByDesc('challenge_id')
            ->paginate(10)
            ->withQueryString();

        return response()->json([
    'summary' => $summary,
    'today' => $today,
    'weekly_activity' => $weeklyActivity,
    'logs' => $logs,
])->header('Cache-Control', 'no-store');

    }
}