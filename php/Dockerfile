FROM php:8.3-fpm-alpine
RUN docker-php-ext-install mysqli \
 && mkdir -p /workspaces && chown 82:82 /workspaces
COPY php/php.ini /usr/local/etc/php/conf.d/zz-playground.ini
COPY php/pool.conf /usr/local/etc/php-fpm.d/zz-playground.conf
