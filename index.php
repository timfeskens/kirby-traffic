<?php

declare(strict_types=1);

use Kirby\Cms\App as Kirby;
use Kirby\Exception\InvalidArgumentException;
use Kirby\Exception\PermissionException;
use TimFeskens\Traffic\Traffic;

require_once __DIR__ . '/src/Traffic.php';

Kirby::plugin('timfeskens/traffic', [
    'options' => ['enabled' => true, 'hosts' => [], 'timezone' => 'Europe/Amsterdam'],
    'hooks' => [
        'page.render:after' => function ($page, $contentType, $html) {
            $kirby = kirby();
            try {
                if ($page->isErrorPage() || !$page->isPublished()
                    || !in_array($contentType, [null, 'html'], true)
                    || $kirby->response()->code() >= 300) {
                    return $html;
                }
                Traffic::recordRequest($kirby, $page->isHomePage() ? '/' : $page->id());
            } catch (\Throwable) {
                // Analytics must never break page rendering or retry a failed write.
            }
            return $html;
        },
    ],
    'areas' => [
        'traffic' => function () {
            return [
                'label' => 'Verkeer',
                'icon' => 'chart',
                'menu' => Traffic::isAdmin(kirby()->user()),
                'link' => 'traffic',
                'views' => [[
                    'pattern' => 'traffic/(:num?)',
                    'action' => function ($days = '30') {
                        if (!Traffic::isAdmin(kirby()->user())) {
                            throw new PermissionException(message: 'Alleen beheerders kunnen verkeersgegevens bekijken.');
                        }
                        return [
                            'component' => 'timfeskens-traffic-view',
                            'title' => 'Verkeer',
                            'props' => ['baseUrl' => kirby()->site()->url(), 'report' => Traffic::report(
                                kirby()->root('logs') . '/traffic/views.sqlite',
                                (int)$days,
                                kirby()->option('timfeskens.traffic.timezone', 'Europe/Amsterdam')
                            )],
                        ];
                    },
                ], [
                    'pattern' => 'traffic-deprecated/(:num?)',
                    'action' => fn ($days = null) => \Kirby\Panel\Panel::go('traffic' . ($days ? '/' . $days : '')),
                ]],
            ];
        },
    ],
    'api' => ['routes' => [[
        'pattern' => 'traffic/destination',
        'method' => 'POST',
        'action' => function () {
            if (!Traffic::isAdmin(kirby()->user())) throw new PermissionException();
            $value = kirby()->request()->get('value');
            $page = is_string($value) && str_starts_with($value, 'page://') ? kirby()->page($value) : null;
            if (!$page || !$page->isPublished() || $page->isErrorPage() || !$page->guards()->isAvailable('read')) {
                throw new InvalidArgumentException(message: 'Kies een gepubliceerde pagina.');
            }
            return ['url' => $page->url()];
        },
    ]]],
]);
