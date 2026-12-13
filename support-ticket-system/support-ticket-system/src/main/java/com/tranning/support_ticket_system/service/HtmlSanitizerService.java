package com.tranning.support_ticket_system.service;

import org.owasp.html.HtmlPolicyBuilder;
import org.owasp.html.PolicyFactory;
import org.springframework.stereotype.Service;

@Service
public class HtmlSanitizerService {

    private static final PolicyFactory HTML_POLICY =
            new HtmlPolicyBuilder().allowElements(
                            "p", "br",
                            "b", "strong",
                            "i", "em", "u",
                            "ul", "ol", "li",
                            "blockquote",
                            "h1", "h2", "h3",
                            "h4", "h5", "h6",
                            "a", "code", "pre"
                    )

                    .allowAttributes("href", "title")
                    .onElements("a")

                    .allowUrlProtocols("https", "http", "mailto")

                    .requireRelNofollowOnLinks()

                    .toFactory();

    public String sanitize(String html) {

        if (html == null) {
            return null;
        }

        return HTML_POLICY.sanitize(html);
    }
}