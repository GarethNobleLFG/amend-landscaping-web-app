package middleware

import (
	"io"
	"net/http"
	"strings"

	"cerm-api/internal/service"

	"github.com/gofiber/fiber/v2"
)

func JobCompletionUpload() fiber.Handler {
	return func(c *fiber.Ctx) error {
		if !strings.HasPrefix(strings.ToLower(c.Get("Content-Type")), "multipart/form-data") {
			return c.Next()
		}

		form, err := c.MultipartForm()
		if err != nil || form == nil {
			return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "Invalid multipart form data"})
		}

		files := form.File["images"]
		parsed := make([]service.CompletionImageInput, 0, len(files))

		for _, fh := range files {
			if fh.Size <= 0 {
				continue
			}

			file, err := fh.Open()
			if err != nil {
				return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "Failed to open image"})
			}

			data, err := io.ReadAll(file)
			_ = file.Close()
			if err != nil {
				return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": "Failed to read image"})
			}

			contentType := fh.Header.Get("Content-Type")
			if contentType == "" && len(data) > 0 {
				contentType = http.DetectContentType(data)
			}

			parsed = append(parsed, service.CompletionImageInput{
				Filename:    fh.Filename,
				ContentType: contentType,
				Data:        data,
			})
		}

		c.Locals("parsed_completion_images", parsed)
		return c.Next()
	}
}
